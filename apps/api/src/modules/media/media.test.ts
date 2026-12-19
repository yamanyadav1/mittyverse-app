import { randomUUID, createHash } from 'node:crypto';
import sharp from 'sharp';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import type { ObjectId } from 'mongodb';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.ts';
import { env } from '../../config/env.ts';
import { prisma } from '../../lib/prisma.ts';
import { signAccessToken } from '../../lib/jwt.ts';
import { mediaBucket, mediaDb, closeMediaDb } from '../../lib/media-db.ts';
import { mediaUrl } from '../../lib/media-url.ts';
import { byteRange } from './media.routes.ts';

it('supports video ranges and rejects malformed or unsatisfiable requests', () => {
  expect(byteRange(undefined, 100)).toBeUndefined();
  expect(byteRange('bytes=0-9', 100)).toEqual({ start: 0, end: 9 });
  expect(byteRange('bytes=90-', 100)).toEqual({ start: 90, end: 99 });
  expect(byteRange('bytes=-10', 100)).toEqual({ start: 90, end: 99 });
  expect(byteRange('bytes=5-999', 100)).toEqual({ start: 5, end: 99 });
  for (const invalid of ['bytes=100-', 'bytes=9-2', 'bytes=-0', 'bytes=-', 'bytes=0-1,2-3'])
    expect(byteRange(invalid, 100)).toBeNull();
});
it('blocks unauthenticated files and public temporary-upload paths', async () => {
  const app = createApp();
  await request(app).get('/api/v1/media/000000000000000000000000').expect(401);
  await request(app).get('/uploads/a.jpg').expect(404);
});

describe.runIf(
  process.env.MONGO_TEST_DB === '1' &&
    env.MONGODB_URI.split('?')[0]?.endsWith('/mittyverse_migration_test'),
)('private MongoDB media', () => {
  const app = createApp();
  const prefix = randomUUID();
  const roles = ['STUDENT', 'STUDENT', 'PARENT', 'PARENT', 'MENTOR'] as const;
  const users = roles.map((role, i) => ({
    id: prefix + i,
    email: prefix + i + '@example.test',
    role,
    name: 'Media test',
    passwordHash: 'unused',
    batchId: i === 0 ? prefix : null,
  }));
  const tokens = users.map((user) => signAccessToken({ sub: user.id, role: user.role }));
  const auth = (i: number) => 'Bearer ' + tokens[i];
  let url: string;
  let ticketUrl: string;
  let fileId: ObjectId;
  const path = (value: string) => {
    const u = new URL(value);
    return u.pathname + u.search;
  };
  beforeAll(async () => {
    await prisma.batch.create({ data: { id: prefix, name: prefix } });
    await prisma.user.createMany({ data: users });
    await prisma.parentLink.create({ data: { parentId: users[2]!.id, childId: users[0]!.id } });
    const photo = await sharp({
      create: { width: 64, height: 64, channels: 3, background: 'purple' },
    })
      .png()
      .toBuffer();
    const response = await request(app)
      .post('/api/v1/gallery')
      .set('Authorization', auth(0))
      .attach('file', photo, 'photo.png')
      .expect(201);
    ticketUrl = response.body.data.url;
    const row = await prisma.galleryItem.findUniqueOrThrow({
      where: { id: response.body.data.id },
    });
    url = row.url;
    expect(url).not.toContain('?');
    fileId = (await (await mediaBucket()).find({}).toArray()).find(
      (entry) => mediaUrl(entry._id.toHexString()) === url,
    )!._id;
  });
  afterAll(async () => {
    await prisma.video.deleteMany({ where: { mentorId: users[4]!.id } });
    await prisma.galleryItem.deleteMany({ where: { userId: users[0]!.id } });
    await prisma.project.deleteMany({ where: { userId: users[0]!.id } });
    await prisma.parentLink.deleteMany({
      where: { parentId: { in: [users[2]!.id, users[3]!.id] } },
    });
    await prisma.revokedSession.deleteMany({
      where: { tokenHash: createHash('sha256').update(tokens[0]!).digest('hex') },
    });
    await prisma.user.deleteMany({ where: { id: { in: users.map((user) => user.id) } } });
    await prisma.batch.delete({ where: { id: prefix } });
    if (fileId) await (await mediaBucket()).delete(fileId);
    await closeMediaDb();
  });
  it('stores real bytes in GridFS and supports private native tickets, HEAD and seeking', async () => {
    const ticket = new URL(ticketUrl).searchParams.get('ticket');
    await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer ' + ticket)
      .expect(401);
    const db = await mediaDb();
    expect(
      await db.collection('media.chunks').countDocuments({ files_id: fileId }),
    ).toBeGreaterThan(0);
    const full = await request(app).get(path(ticketUrl)).expect(200);
    expect(full.headers['cache-control']).toBe('private, no-store');
    expect(full.headers['content-type']).toMatch(/^image\/jpeg/);
    const partial = await request(app).get(path(ticketUrl)).set('Range', 'bytes=0-9').expect(206);
    expect(partial.body).toEqual(full.body.subarray(0, 10));
    await request(app)
      .head(path(ticketUrl))
      .expect(200)
      .expect('Content-Length', String(full.body.length));
    await request(app).get(path(ticketUrl)).set('Range', 'bytes=999999-').expect(416);
  });
  it('limits private gallery files to the student, linked parent and staff', async () => {
    for (const i of [0, 2, 4])
      await request(app).get(path(url)).set('Authorization', auth(i)).expect(200);
    for (const i of [1, 3])
      await request(app).get(path(url)).set('Authorization', auth(i)).expect(404);
    const list = await request(app)
      .get('/api/v1/gallery')
      .set('Authorization', auth(1))
      .expect(200);
    expect(JSON.stringify(list.body)).not.toContain(fileId.toHexString());
  });
  it('checks current project visibility and enrollment on every request', async () => {
    await prisma.galleryItem.deleteMany({ where: { url } });
    const project = await prisma.project.create({
      data: {
        userId: users[0]!.id,
        title: 'Private',
        description: 'Test',
        coverUrl: url,
        visibility: 'PRIVATE',
      },
    });
    await request(app).get(path(ticketUrl)).expect(200);
    await request(app).get(path(url)).set('Authorization', auth(4)).expect(404);
    await prisma.project.update({ where: { id: project.id }, data: { visibility: 'MENTORS' } });
    await request(app).get(path(url)).set('Authorization', auth(4)).expect(200);
    await request(app).get(path(url)).set('Authorization', auth(1)).expect(404);
    await prisma.project.delete({ where: { id: project.id } });
    await prisma.video.create({
      data: { url, mentorId: users[4]!.id, title: 'Batch video', batchId: prefix },
    });
    await request(app).get(path(url)).set('Authorization', auth(0)).expect(200);
    await request(app).get(path(url)).set('Authorization', auth(1)).expect(404);
    await prisma.user.update({ where: { id: users[0]!.id }, data: { batchId: null } });
    await request(app).get(path(ticketUrl)).expect(404);
    await prisma.user.update({ where: { id: users[0]!.id }, data: { batchId: prefix } });
  });
  it('rejects expired, mismatched and revoked delivery tickets', async () => {
    const expired = jwt.sign(
      { sub: users[0]!.id, role: 'STUDENT', file: fileId.toHexString(), session: 'x' },
      env.JWT_SECRET,
      { audience: 'mittyverse-media', expiresIn: -1 },
    );
    await request(app)
      .get(path(url) + '?ticket=' + expired)
      .expect(401);
    await request(app)
      .get(path(ticketUrl).replace(fileId.toHexString(), '000000000000000000000000'))
      .expect(401);
    await prisma.revokedSession.create({
      data: {
        tokenHash: createHash('sha256').update(tokens[0]!).digest('hex'),
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    await request(app).get(path(ticketUrl)).expect(401);
    await request(app).get(path(url)).set('Authorization', auth(0)).expect(401);
  });
});
