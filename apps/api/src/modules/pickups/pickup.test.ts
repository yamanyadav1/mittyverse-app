import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createApp } from '../../app.ts';
import { env } from '../../config/env.ts';
import { signAccessToken } from '../../lib/jwt.ts';
import { prisma } from '../../lib/prisma.ts';
import { clearExpiredPasses, pickupDay, portrait } from './pickup.service.ts';

it('expires visitor requests at midnight IST', () => {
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
it('applies a selected crop and rejects invalid crop coordinates', async () => {
  const buffer = await sharp({
    create: { width: 240, height: 160, channels: 3, background: 'red' },
  })
    .png()
    .toBuffer();
  const file = { buffer } as Express.Multer.File;
  const cropped = await portrait(file, JSON.stringify({ x: 0.25, y: 0, width: 0.5, height: 1 }));
  const metadata = await sharp(Buffer.from(cropped.split(',')[1]!, 'base64')).metadata();
  expect([metadata.width, metadata.height]).toEqual([120, 160]);
  for (const crop of [
    'invalid',
    '{"x":-1,"y":0,"width":1,"height":1}',
    '{"x":0.9,"y":0,"width":1,"height":1}',
  ])
    await expect(portrait(file, crop)).rejects.toMatchObject({ status: 400 });
});
it('blocks unauthenticated and student access to pickup records', async () => {
  // This unit check must not connect to Atlas or depend on a running test database.
  const account = vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);
  const revoked = vi.spyOn(prisma.revokedSession, 'findUnique').mockResolvedValue(null);
  try {
    const app = createApp();
    await request(app).get('/api/v1/pickups/notices').expect(401);
    await request(app)
      .get('/api/v1/pickups/notices')
      .set('Authorization', 'Bearer ' + signAccessToken({ role: 'STUDENT', sub: 'test' }))
      .expect(401);
    account.mockResolvedValue({ role: 'STUDENT', sessionVersion: 0 } as never);
    await request(app)
      .get('/api/v1/pickups/notices')
      .set('Authorization', 'Bearer ' + signAccessToken({ role: 'STUDENT', sub: 'test' }))
      .expect(403);
  } finally {
    account.mockRestore();
    revoked.mockRestore();
  }
});

// Opt into the full flow only with an isolated, migrated local test database.
describe.runIf(
  process.env.MONGO_TEST_DB === '1' &&
    env.MONGODB_URI.split('?')[0]?.endsWith('/mittyverse_migration_test'),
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
    await post(card + '/members')
      .field({ guestName: 'Test', relationship: 'Mother' })
      .attach('file', photo, 'face.png')
      .expect(400);
    for (const who of ['parent', 'child'])
      await post(card + '/photo/' + who)
        .attach('file', photo, 'photo.png')
        .expect(200);
    await prisma.parentLink.create({ data: { parentId: id + '1', childId } });
    await post(prefix + '/desk/' + childId + '/visitor', 3)
      .field({ day: '2000-01-01', parentId, guestName: 'Test', relationship: 'Aunt' })
      .attach('file', photo, 'photo.png')
      .expect(409);
  });
  it('retires pickup code generation and redemption for every role', async () => {
    for (const path of ['/self', '/guest'])
      await post(card + path)
        .send({ day })
        .expect(410);
    for (const role of [3, 4])
      for (const path of ['/check', '/collect'])
        await post(prefix + path, role)
          .send({ code: '12345678' })
          .expect(410);
  });
  it('saves parent portraits atomically and restricts updates to the linked parent', async () => {
    const before = (await get(card)).body.data;
    await post(card + '/primary', 1)
      .attach('file', photo, 'parent.png')
      .expect(400);
    await post(card + '/primary')
      .attach('file', photo, 'parent.png')
      .attach('childFile', Buffer.from('invalid'), 'child.jpg')
      .expect(400);
    expect((await get(card)).body.data.pickupParentPhoto).toBe(before.pickupParentPhoto);
    await post(card + '/primary')
      .attach('file', photo, 'parent.png')
      .attach('childFile', photo, 'child.png')
      .expect(200);
    expect((await get(card)).body.data.pickupParentPhoto).toMatch(/^data:image/);
    await post(card + '/primary')
      .field({ guestName: 'Updated Parent', relationship: 'Mother' })
      .expect(200);
    const updated = (await get(card)).body.data;
    expect(updated.pickupName).toBe('Updated Parent');
    expect(updated.pickupRelationship).toBe('Mother');
    await post(card + '/primary')
      .field({ guestName: '123', relationship: 'Mother' })
      .expect(400);
    expect((await get(card)).body.data.pickupName).toBe('Updated Parent');
  });
  it('supports several reusable IDs, checks the child and rechecks revocation at handover', async () => {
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
    const firstBefore = (await get(card)).body.data.familyCards.find(
      (m: { number: string }) => m.number === first,
    );
    await post(card + '/members/' + second)
      .field({ guestName: 'Updated Brother', relationship: 'Brother' })
      .attach('childFile', photo, 'child.png')
      .expect(201);
    const after = (await get(card)).body.data.familyCards;
    expect(after.find((m: { number: string }) => m.number === first)).toEqual(firstBefore);
    expect(after.find((m: { number: string }) => m.number === second).name).toBe('Updated Brother');
    await post(card + '/members/' + first, 1)
      .field({ guestName: 'Wrong Parent', relationship: 'Brother' })
      .attach('file', photo, 'photo.png')
      .expect(404);

    const summary = (await get(card)).body.data;
    expect(summary.familyCards).toHaveLength(2);
    expect((await get(card, 1)).body.data.familyCards).toHaveLength(0);
    await post(desk + '/check', 3)
      .send({ number: summary.parentNumber })
      .expect(200);
    await request(app)
      .delete(prefix + '/card/unlinked-child/primary')
      .set('Authorization', auth[0]!)
      .expect(403);
    await request(app)
      .delete(card + '/primary')
      .set('Authorization', auth[0]!)
      .expect(204);
    expect((await get(card)).body.data.pickupParentPhoto).toBeNull();
    expect((await get(card)).body.data.familyCards).toHaveLength(2);
    await post(desk + '/check', 3)
      .send({ number: summary.parentNumber })
      .expect(409);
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
    expect((await get(card)).body.data.pass).not.toHaveProperty('code');
    expect((await get(card)).body.data.pass).toMatchObject({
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
    expect((await get(card)).body.data.pass.guestPhoto).toMatch(/^data:image/);
    const history = (await get(card)).body.data.history;
    expect(history).toHaveLength(3);
    expect(history.every((item: { guestPhoto: string }) => item.guestPhoto)).toBe(true);
    await prisma.parentLink.delete({ where: { parentId_childId: { parentId, childId } } });
  });
  it('prevents simultaneous requests, double handover and reuse', async () => {
    await prisma.parentLink.create({ data: { parentId, childId } });
    const path = prefix + '/desk/' + childId + '/visitor';
    const ask = () =>
      post(path, 3)
        .field({ day, parentId, guestName: 'Test Visitor', relationship: 'Aunt' })
        .attach('file', photo, 'face.png');
    const both = await Promise.all([ask(), ask()]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    const pass = (await get(card)).body.data.pass;
    await post(card + '/visitor/' + pass.id + '/approve').expect(200);
    const release = await Promise.all(
      [3, 4].map((i) => post(path + '/' + pass.id + '/collect', i).send({ checkedIdentity: true })),
    );
    expect(release.map((r) => r.status).sort()).toEqual([200, 409]);
    await ask().expect(409);
  });
  it('rejects expired visitors and clears photos', async () => {
    await prisma.pickupPass.deleteMany({ where: { childId } });
    const path = prefix + '/desk/' + childId + '/visitor';
    const res = await post(path, 4)
      .field({ day, parentId, guestName: 'Test Visitor', relationship: 'Aunt' })
      .attach('file', photo, 'face.png')
      .expect(201);
    const where = { id: res.body.data.id };
    await prisma.pickupPass.update({ where, data: { expiresAt: new Date(Date.now() - 1000) } });
    await post(card + '/visitor/' + where.id + '/approve').expect(409);
    await clearExpiredPasses(new Date());
    expect((await prisma.pickupPass.findUniqueOrThrow({ where })).guestPhoto).toBeNull();
  });
});
