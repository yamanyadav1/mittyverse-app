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
  it('supports several reusable IDs, checks the child and rechecks revocation at handover', async () => {
    await prisma.parentLink.create({
      data: { parentId, childId, pickupChildPhoto: 'photo', pickupParentPhoto: 'photo' },
    });
    const desk = prefix + '/desk/' + childId;
    const add = async (relationship: string) =>
      (
        await post(card + '/members')
          .field({ guestName: 'Test Person', relationship })
          .attach('file', photo, 'face.png')
          .expect(201)
      ).body.data.number;
    const first = await add('Mother');
    const second = await add('Brother');
    const summary = (await get(card)).body.data;
    expect(summary.familyCards).toHaveLength(2);
    expect((await get(card, 1)).body.data.familyCards).toHaveLength(0);
    await post(desk + '/check', 3)
      .send({ number: summary.parentNumber })
      .expect(200);
    await post(prefix + '/desk/another/check', 4)
      .send({ number: first })
      .expect(409);
    const check = await post(desk + '/check', 3)
      .send({ number: first })
      .expect(200);
    await request(app)
      .delete(card + '/members/' + first)
      .set('Authorization', auth[1]!)
      .expect(404);
    await request(app)
      .delete(card + '/members/' + first)
      .set('Authorization', auth[0]!)
      .expect(204);
    await post(desk + '/collect', 4)
      .send({ number: first, revision: check.body.data.revision, checkedIdentity: true })
      .expect(409);
    const live = await post(desk + '/check', 4)
      .send({ number: second })
      .expect(200);
    const input = { number: second, revision: live.body.data.revision, checkedIdentity: true };
    await post(desk + '/collect', 4)
      .send(input)
      .expect(200);
    await post(desk + '/collect', 3)
      .send(input)
      .expect(409);
    await prisma.pickupPass.deleteMany({ where: { childId } });
    await post(desk + '/check', 4)
      .send({ number: second })
      .expect(200);
  });
  it('keeps a walk-in locked until the addressed parent approves the exact photo request', async () => {
    const desk = prefix + '/desk/' + childId;
    const ask = async () =>
      (
        await post(desk + '/visitor', 3)
          .field({ parentId, day, guestName: 'Test Visitor', relationship: 'Aunt' })
          .attach('file', photo, 'visitor.png')
          .expect(201)
      ).body.data.id;
    const release = (id: string) =>
      post(desk + '/visitor/' + id + '/collect', 4).send({ checkedIdentity: true });
    const approve = (id: string, i = 0) => post(card + '/visitor/' + id + '/approve', i);
    const cancelRequest = (id: string) =>
      request(app)
        .delete(card + '/' + id)
        .set('Authorization', auth[0]!);
    await post(desk + '/visitor', 4)
      .field({ parentId, day, guestName: 'Visitor', relationship: 'Aunt' })
      .expect(400);
    const id = await ask();
    expect((await get(prefix + '/requests')).body.data[0]).toMatchObject({ id, visitor: true });
    expect((await get(prefix + '/requests', 1)).body.data).toHaveLength(0);
    expect((await get(card)).body.data.pass).toMatchObject({
      code: null,
      guestName: 'Test Visitor',
      approvedAt: null,
    });
    await release(id).expect(409);
    await approve(id, 3).expect(403);
    await approve(id, 1).expect(409);
    await cancelRequest(id).expect(204);
    await approve(id).expect(409);
    await release(id).expect(409);
    const next = await ask();
    await approve(next).expect(200);
    await cancelRequest(next).expect(204);
    await release(next).expect(409);
    const last = await ask();
    await approve(last).expect(200);
    await approve(last).expect(409);
    await release(last).expect(200);
    await release(last).expect(409);
    expect((await get(card)).body.data.pass.guestPhoto).toBeNull();
    await prisma.parentLink.delete({ where: { parentId_childId: { parentId, childId } } });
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
