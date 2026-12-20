import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { createApp } from './app.ts';
import { ageOn, indiaCalendarDate } from './lib/age.ts';
import { signAccessToken } from './lib/jwt.ts';
import { createChildSchema, registerSchema } from './modules/auth/auth.schema.ts';

const app = createApp();
vi.mock('./lib/prisma.ts', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => ({
        role: where.id === 'parent-id' ? 'PARENT' : 'STUDENT',
        sessionVersion: 0,
      })),
    },
    revokedSession: { findUnique: vi.fn(async () => null) },
  },
}));

describe('API basics', () => {
  it.each([
    '/admin/users',
    '/users/me',
    '/parents/children',
    '/pickups/notices',
    '/batches',
    '/attendance/me',
    '/fees/me',
    '/gallery',
    '/projects',
    '/lessons',
    '/videos',
    '/tasks',
    '/holidays',
    '/push/devices',
  ])('requires authentication across protected module %s', async (route) => {
    const res = await request(app).get('/api/v1' + route);
    expect(res.status).toBe(401);
    expect(res.headers['cache-control']).toContain('no-store');
  });
  it('GET /health returns ok', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
  });

  it('rejects protected routes without a token', async () => {
    const res = await request(app).get('/api/v1/users/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('blocks students from mentor-only routes', async () => {
    const token = signAccessToken({ sub: 'student-id', role: 'STUDENT' });
    const res = await request(app)
      .post('/api/v1/attendance')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-11-25', records: [] });
    expect(res.status).toBe(403);
  });

  it('validates request bodies', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '', role: 'STUDENT' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.fieldErrors.email).toBeDefined();
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
  });

  it('rejects oversized bodies without returning a server error', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ password: 'x'.repeat(1024 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    expect(res.body.error.stack).toBeUndefined();
  });
});

describe('Student date of birth', () => {
  const year = Number(indiaCalendarDate(new Date()).slice(0, 4));
  const account = {
    name: 'Test Student',
    email: 'student@example.test',
    password: 'Test-account-123!',
  };

  it('accepts a valid adult leap-day birthday for self-signup and a child DOB for parent signup', () => {
    const dateOfBirth = '2000-02-29';
    expect(registerSchema.safeParse({ ...account, onboarding: { dateOfBirth } }).success).toBe(
      true,
    );
    expect(
      createChildSchema.safeParse({ ...account, dateOfBirth: `${year - 10}-01-01` }).success,
    ).toBe(true);
  });

  it('counts the eighteenth birthday from midnight in India', () => {
    expect(ageOn('2008-12-12', new Date('2026-12-11T18:29:59Z'))).toBe(17);
    expect(ageOn('2008-12-12', new Date('2026-12-11T18:30:00Z'))).toBe(18);
  });

  it.each([
    ['an impossible date', '2000-02-31', 'valid date of birth'],
    ['an underage student', `${year - 10}-01-01`, 'at least 18'],
    ['a future date', `${year + 1}-01-01`, 'valid date of birth'],
    ['an implausibly old date', '1800-01-01', 'valid date of birth'],
    ['a missing date', undefined, 'Enter your date of birth'],
  ])('rejects %s when signing up', async (_case, dateOfBirth, message) => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...account, role: 'STUDENT', onboarding: { dateOfBirth } });
    expect(res.status).toBe(400);
    expect(res.body.error.details.fieldErrors.onboarding.join(' ')).toContain(message);
  });

  it.each([
    ['a future date', `${year + 1}-01-01`, 'valid date of birth'],
    ['an impossible date', `${year - 10}-02-31`, 'valid date of birth'],
    ['an adult', `${year - 20}-01-01`, 'sign up themselves'],
  ])(
    'blocks a parent from creating a child profile using %s',
    async (_case, dateOfBirth, message) => {
      const token = signAccessToken({ sub: 'parent-id', role: 'PARENT' });
      const res = await request(app)
        .post('/api/v1/parents/children/new')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...account, dateOfBirth });
      expect(res.status).toBe(400);
      expect(res.body.error.details.fieldErrors.dateOfBirth.join(' ')).toContain(message);
    },
  );
});
