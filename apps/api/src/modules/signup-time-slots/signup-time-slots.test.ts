import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { createApp } from '../../app.ts';
import { signAccessToken } from '../../lib/jwt.ts';
import { prisma } from '../../lib/prisma.ts';

vi.mock('../../lib/prisma.ts', () => ({
  prisma: {
    signupTimeSlot: { findMany: vi.fn(), upsert: vi.fn() },
    user: { findUnique: vi.fn() },
    revokedSession: { findUnique: vi.fn(async () => null) },
  },
}));

const app = createApp();
const schedulePath = '/api/v1/signup-time-slots';
const evening = { startTime: '16:00', endTime: '18:30' };

describe('Signup time slots', () => {
  it('shows saved settings and defaults before login', async () => {
    vi.mocked(prisma.signupTimeSlot.findMany).mockResolvedValue([{ code: 'EVENING', ...evening }]);
    const res = await request(app).get(schedulePath);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      MORNING: { startTime: '08:00', endTime: '11:00' },
      EVENING: evening,
    });
  });

  it.each(['MENTOR', 'ADMIN'] as const)('lets a %s save a time range', async (role) => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ role, sessionVersion: 0 } as never);
    const token = signAccessToken({ sub: 'staff-id', role });
    vi.mocked(prisma.signupTimeSlot.upsert).mockResolvedValue({ code: 'EVENING', ...evening });
    const res = await request(app)
      .put(`${schedulePath}/EVENING`)
      .set('Authorization', `Bearer ${token}`)
      .send(evening);
    expect(res.status).toBe(200);
    expect(prisma.signupTimeSlot.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { code: 'EVENING' },
        update: evening,
      }),
    );
  });

  it.each(['STUDENT', 'PARENT'] as const)('blocks edits by a %s', async (role) => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ role, sessionVersion: 0 } as never);
    const token = signAccessToken({ sub: 'user-id', role });
    const res = await request(app)
      .put(`${schedulePath}/EVENING`)
      .set('Authorization', `Bearer ${token}`)
      .send(evening);
    expect(res.status).toBe(403);
  });

  it('rejects an end time before the start time', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      role: 'MENTOR',
      sessionVersion: 0,
    } as never);
    const token = signAccessToken({ sub: 'staff-id', role: 'MENTOR' });
    const res = await request(app)
      .put(`${schedulePath}/EVENING`)
      .set('Authorization', `Bearer ${token}`)
      .send({ startTime: '18:30', endTime: '16:00' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.fieldErrors.endTime).toContain(
      'End time must be after the start time',
    );
  });
});
