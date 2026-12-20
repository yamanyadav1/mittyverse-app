import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';
import { createApp } from '../../app.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { authService } from './auth.service.ts';

vi.mock('./auth.service.ts', () => ({
  authService: { login: vi.fn(), register: vi.fn() },
}));
const app = createApp();
beforeEach(() => {
  vi.clearAllMocks();
});

it('limits failed logins per normalized email across IPs and role tabs without blocking other accounts', async () => {
  vi.mocked(authService.login).mockRejectedValue(
    ApiError.unauthorized('Invalid email or password'),
  );
  const email = randomUUID() + '@example.test';
  for (let i = 0; i < 10; i++) {
    await request(app)
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', `198.51.100.${i + 1}`)
      .send({
        email: i % 2 ? email.toUpperCase() : email,
        password: 'invalid',
        role: i % 2 ? 'PARENT' : 'STUDENT',
      })
      .expect(401);
  }
  const blocked = await request(app)
    .post('/api/v1/auth/login')
    .set('X-Forwarded-For', '198.51.100.99')
    .send({ email, password: 'invalid', role: 'MENTOR' })
    .expect(429);
  expect(blocked.body.error.code).toBe('RATE_LIMITED');
  expect(blocked.headers['retry-after']).toBeDefined();
  expect(authService.login).toHaveBeenCalledTimes(10);
  await request(app)
    .post('/api/v1/auth/login')
    .set('X-Forwarded-For', '198.51.100.99')
    .send({
      email: randomUUID() + '@example.test',
      password: 'invalid',
      role: 'STUDENT',
    })
    .expect(401);
});

it('does not count successful logins against the account failure allowance', async () => {
  vi.mocked(authService.login).mockResolvedValue({
    user: { id: 'unit-test' },
    accessToken: 'fake-token',
  } as never);
  const email = randomUUID() + '@example.test';
  for (let i = 0; i < 12; i++) {
    await request(app)
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', `203.0.113.${i + 1}`)
      .send({ email, password: 'test-password', role: 'STUDENT' })
      .expect(200);
  }
  expect(authService.login).toHaveBeenCalledTimes(12);
});
