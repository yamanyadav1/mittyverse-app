import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from './app.ts';
import { signAccessToken } from './lib/jwt.ts';

const app = createApp();

describe('API basics', () => {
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
});
