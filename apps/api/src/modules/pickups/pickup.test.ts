import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../../app.ts';
import { env } from '../../config/env.ts';
import { signAccessToken } from '../../lib/jwt.ts';
import { prisma } from '../../lib/prisma.ts';
import { clearExpiredPasses, pickupDay, portrait } from './pickup.service.ts';

it('expires pickup codes at midnight IST', () => {
  expect(pickupDay(new Date('2026-12-31T18:29:59Z'))).toEqual({
    day: '2026-12-31',
    expiresAt: new Date('2026-12-31T18:30:00Z'),
  });
  expect(pickupDay(new Date('2026-12-31T18:30:00Z')).day).toBe('2027-01-01');
});
it('rejects disguised non-images', async () => {
  await expect(
    portrait({ buffer: Buffer.from('not an image') } as Express.Multer.File),
  ).rejects.toMatchObject({ status: 400 });
});
it('blocks unauthenticated and student access to pickup records', async () => {
  const app = createApp();
  await request(app).get('/api/v1/pickups/notices').expect(401);
  await request(app)
    .get('/api/v1/pickups/notices')
    .set('Authorization', 'Bearer ' + signAccessToken({ role: 'STUDENT', sub: 'test' }))
    .expect(403);
});

// Opt into the full flow only with an isolated, migrated local test database.
describe.runIf(
  process.env.PICKUP_TEST_DB === '1' && new URL(env.DATABASE_URL).hostname === '127.0.0.1',
)('pickup API', () => {
  const app = createApp();
  const id = randomUUID();
  const users = (['PARENT', 'PARENT', 'STUDENT', 'MENTOR', 'ADMIN'] as const).map((role, i) => ({
    id: id + i,
    role,
    name: 'Test ' + i,
    email: id + i + '@example.test',
    passwordHash: 'unused',
  }));
  const auth = users.map((user) => 'Bearer ' + signAccessToken({ role: user.role, sub: user.id }));
  const prefix = '/api/v1/pickups';
  const card = prefix + '/card/' + id + '2';
  const parentId = id + '0';
  const childId = id + '2';
  const get = (path: string, i = 0) => request(app).get(path).set('Authorization', auth[i]!);
  const post = (path: string, i = 0) => request(app).post(path).set('Authorization', auth[i]!);
  const day = pickupDay(new Date()).day;
  let photo: Buffer;
  beforeAll(async () => {
    photo = await sharp({ create: { width: 128, height: 128, channels: 3, background: 'red' } })
      .png()
      .toBuffer();
    await prisma.user.createMany({ data: users });
    await prisma.parentLink.create({ data: { parentId, childId } });
  });
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: users.map((u) => u.id) } } });
  });

  it('restricts links, requires photos and disallows stale dates', async () => {
    await get(card, 1).expect(403);
    await get(card, 3).expect(403);
    await get(prefix + '/notices').expect(403);
    await post(card + '/self')
      .send({ day })
      .expect(400);
    for (const who of ['parent', 'child'])
      await post(card + '/photo/' + who)
        .attach('file', photo, 'photo.png')
        .expect(200);
    await post(card + '/self')
      .send({ day: '2000-01-01' })
      .expect(409);
    await post(card + '/guest')
      .field({ day, guestName: 'A Test', relationship: 'Uncle' })
      .expect(400);
  });
  it('notifies both staff roles, keeps passes private, invalidates a checked but revoked code', async () => {
    const {
      body: {
        data: { id: passId },
      },
    } = await post(card + '/guest')
      .field({ day, guestName: 'A Test', relationship: 'Uncle' })
      .attach('file', photo, 'photo.png')
      .expect(201);
    const {
      body: {
        data: { pass },
      },
    } = await get(card).expect(200);
    expect(pass.code).toMatch(/^\d{8}$/);
    const other = { parentId: id + '1', childId };
    await prisma.parentLink.create({
      data: { ...other, pickupChildPhoto: 'photo', pickupParentPhoto: 'photo' },
    });
    const secondParent = await get(card, 1).expect(200);
    expect(secondParent.body.data).toMatchObject({ otherParent: true, pass: null });
    expect(secondParent.text).not.toContain(pass.code);
    await post(card + '/self', 1)
      .send({ day })
      .expect(409);
    expect(await prisma.pushJob.count({ where: { pickupId: passId } })).toBe(1);
    for (const i of [3, 4]) {
      const res = await get(prefix + '/notices', i).expect(200);
      expect(res.body.data).toContainEqual(expect.objectContaining({ id: passId, child: 'Test' }));
      expect(res.text).not.toMatch(/guestName|Photo|code|email/);
    }
    await post(card + '/photo/child')
      .attach('file', photo, 'photo.png')
      .expect(409);
    await post(prefix + '/check', 0)
      .send({ code: pass.code })
      .expect(403);
    const checked = await post(prefix + '/check', 3)
      .send({ code: pass.code })
      .expect(200);
    expect(checked.body.data.pass.guestPhoto).toMatch(/^data:image\/jpeg/);
    await request(app)
      .delete(card + '/' + passId)
      .set('Authorization', auth[1]!)
      .expect(409);
    await request(app)
      .delete(card + '/' + passId)
      .set('Authorization', auth[0]!)
      .expect(204);
    await post(prefix + '/collect', 3)
      .send({ id: passId, code: pass.code, checkedIdentity: true })
      .expect(409);
    expect(await prisma.pickupPass.findUnique({ where: { id: passId } })).toMatchObject({
      code: null,
      guestPhoto: null,
      dayKey: null,
    });
  });
  it('rejects an expired pass and invalidates it on unlink', async () => {
    await post(card + '/self')
      .send({ day })
      .expect(201);
    const {
      body: {
        data: { pass },
      },
    } = await get(card);
    await prisma.pickupPass.update({
      where: { id: pass.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await post(prefix + '/check', 4)
      .send({ code: pass.code })
      .expect(409);
    await clearExpiredPasses(new Date());
    expect(await prisma.pickupPass.findUnique({ where: { id: pass.id } })).toMatchObject({
      code: null,
    });
    await prisma.pickupPass.delete({ where: { id: pass.id } });
    await post(card + '/self')
      .send({ day })
      .expect(201);
    const current = (await get(card)).body.data;
    await prisma.parentLink.delete({ where: { parentId_childId: { parentId, childId } } });
    await post(prefix + '/check', 4)
      .send({ code: current.pass.code })
      .expect(409);
  });
  it('prevents simultaneous issuance, double handover and reuse', async () => {
    await prisma.parentLink.create({
      data: { parentId, childId, pickupChildPhoto: 'photo', pickupParentPhoto: 'photo' },
    });
    const issued = await Promise.all([0, 1].map(() => post(card + '/self').send({ day })));
    expect(issued.map((r) => r.status).sort()).toEqual([201, 409]);
    const {
      body: {
        data: { pass },
      },
    } = await get(card);
    const input = { id: pass.id, code: pass.code };
    await post(prefix + '/collect', 3)
      .send(input)
      .expect(400);
    const both = await Promise.all(
      [3, 4].map((i) => post(prefix + '/collect', i).send({ ...input, checkedIdentity: true })),
    );
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    await post(prefix + '/check', 3)
      .send({ code: pass.code })
      .expect(409);
    await post(card + '/self')
      .send({ day })
      .expect(409);
  });
});
