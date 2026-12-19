import { beforeEach, expect, it, vi } from 'vitest';
import { prisma } from '../../lib/prisma.ts';
import { messageFor, sendJob } from './push.worker.ts';

vi.mock('../../lib/prisma.ts', () => ({
  prisma: {
    pushDevice: { findMany: vi.fn(), deleteMany: vi.fn() },
    pushReceipt: { createMany: vi.fn(async () => ({ count: 0 })) },
    pushJob: { updateMany: vi.fn(async () => ({ count: 1 })) },
    $transaction: vi.fn(async (operations: Promise<unknown>[]) => Promise.all(operations)),
  },
}));
const now = new Date('2026-12-19T11:00:00Z');
const lesson = {
  title: 'Robotics',
  startsAt: new Date(now.getTime() - 45 * 60_000),
  endsAt: new Date(now.getTime() + 15 * 60_000),
  batchId: 'batch',
  createdAt: now,
  date: now,
};
const job = (kind: string) =>
  ({
    kind,
    id: 'test',
    lesson,
    video: null,
    pickup: null,
    sentTokens: [],
    expiresAt: new Date(Date.now() + 60_000),
  }) as unknown as Parameters<typeof messageFor>[0];
beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});
it('includes session title, time range and remaining minutes only in the valid window', () => {
  const message = messageFor(job('SESSION_ENDING'), now);
  expect(message?.body).toContain('Robotics');
  expect(message?.body).toContain('15 min');
  expect(message?.body).toContain('IST');
  expect(messageFor(job('SESSION_ENDING'), new Date(now.getTime() + 16 * 60_000))).toBeNull();
  expect(messageFor(job('SESSION_ENDED'), now)).toBeNull();
  expect(messageFor(job('SESSION_ENDED'), new Date(now.getTime() + 16 * 60_000))?.body).toContain(
    'Session ended',
  );
});
it('retries credential and transient push errors instead of silently marking them delivered', async () => {
  vi.mocked(prisma.pushDevice.findMany).mockResolvedValue([
    { token: 'ExponentPushToken[test]', updatedAt: now },
  ] as never);
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({ data: [{ status: 'error', details: { error: 'InvalidCredentials' } }] }),
        ),
    ),
  );
  expect(await sendJob(job('CLASS_POSTED'), now)).toBe(true);
  expect(prisma.pushJob.updateMany).toHaveBeenCalledWith(
    expect.objectContaining({ data: { sentTokens: { push: [] } } }),
  );
});
