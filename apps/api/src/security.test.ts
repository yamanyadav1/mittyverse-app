import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';
import { env } from './config/env.ts';
import { prisma } from './lib/prisma.ts';
import { signAccessToken } from './lib/jwt.ts';

describe.runIf(
  process.env.MONGO_TEST_DB === '1' &&
    env.MONGODB_URI.split('?')[0]?.endsWith('/mittyverse_migration_test'),
)('security access regression', () => {
  const app = createApp();
  const id = randomUUID();
  const users = (['STUDENT', 'PARENT', 'MENTOR'] as const).map((role, i) => ({
    id: id + i,
    role,
    name: 'Security Test',
    email: id + i + '@example.test',
    passwordHash: 'unused',
  }));
  const token = (i: number, version = 0) =>
    signAccessToken({ sub: users[i]!.id, role: users[i]!.role, version });
  beforeAll(async () => {
    await prisma.user.createMany({ data: users });
    await prisma.parentLink.create({ data: { parentId: id + '1', childId: id + '0' } });
    await prisma.project.create({
      data: {
        id,
        userId: id + '0',
        title: 'Private',
        description: 'Private test',
        visibility: 'PRIVATE',
        images: {
          create: { userId: id + '0', mediaType: 'IMAGE', url: 'https://example.test/private.jpg' },
        },
      },
    });
  });
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: users.map((u) => u.id) } } });
  });
  it('denies unknown users, stale roles, unrelated children and private project media', async () => {
    await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer ' + signAccessToken({ sub: 'deleted-user', role: 'ADMIN' }))
      .expect(401);
    await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', 'Bearer ' + signAccessToken({ sub: id + '0', role: 'ADMIN' }))
      .expect(401);
    await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer ' + token(1))
      .set('X-Child-Id', 'unlinked-child')
      .expect(403);
    await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer ' + token(1))
      .set('X-Child-Id', id + '0')
      .expect(200);
    await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', 'Bearer ' + token(1))
      .set('X-Child-Id', id + '0')
      .send({ name: 'No' })
      .expect(403);
    const gallery = await request(app)
      .get('/api/v1/gallery?userId=' + id + '0')
      .set('Authorization', 'Bearer ' + token(2))
      .expect(200);
    expect(JSON.stringify(gallery.body)).not.toContain('private.jpg');
    const profile = await request(app)
      .get('/api/v1/users/' + id + '0/profile')
      .set('Authorization', 'Bearer ' + token(1))
      .expect(200);
    expect(JSON.stringify(profile.body)).not.toContain('private.jpg');
    expect(JSON.stringify(profile.body)).not.toContain(users[0]!.email);
  });
  it('revokes the exact signed-out token and invalidates sessions after password revision', async () => {
    const old = token(0);
    await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', 'Bearer ' + old)
      .expect(204);
    await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer ' + old)
      .expect(401);
    const valid = token(0);
    await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer ' + valid)
      .expect(200);
    await prisma.user.update({
      where: { id: id + '0' },
      data: { sessionVersion: { increment: 1 } },
    });
    await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer ' + valid)
      .expect(401);
    await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer ' + token(0, 1))
      .expect(200);
  });
});
