import { beforeEach, expect, it, vi } from 'vitest';
import { prisma } from '../../lib/prisma.ts';
import { messageFor, sendJob, sendPushTest } from './push.worker.ts';

vi.mock('../../lib/prisma.ts', () => ({
  prisma: {
    pushDevice: { findMany: vi.fn(), deleteMany: vi.fn() },
    parentLink: { findMany: vi.fn() },
    pushReceipt: { upsert: vi.fn(async () => ({})) },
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

it('personalizes parent session alerts with only their linked child names', async () => {
  vi.mocked(prisma.pushDevice.findMany).mockResolvedValue([
    { token: 'ExponentPushToken[parent-a]', userId: 'parent-a', updatedAt: now },
    { token: 'ExponentPushToken[parent-b]', userId: 'parent-b', updatedAt: now },
  ] as never);
  vi.mocked(prisma.parentLink.findMany).mockResolvedValue([
    { parentId: 'parent-a', child: { name: 'Ananya' } },
    { parentId: 'parent-b', child: { name: 'Paras' } },
  ] as never);
  const send = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        data: [
          { status: 'ok', id: 'receipt-a' },
          { status: 'ok', id: 'receipt-b' },
        ],
      }),
    ),
  );
  vi.stubGlobal('fetch', send);
  const scheduled = job('SESSION_ENDING');
  scheduled.lesson = {
    ...scheduled.lesson!,
    startsAt: new Date(Date.now() - 45 * 60_000),
    endsAt: new Date(Date.now() + 14 * 60_000),
  };
  await sendJob(scheduled, now);
  const messages = JSON.parse(send.mock.calls[0]![1].body);
  expect(messages[0].body).toContain('Ananya');
  expect(messages[0].body).not.toContain('Paras');
  expect(messages[1].body).toContain('Paras');
  expect(messages[1].body).not.toContain('Ananya');
  expect(messages[0].channelId).toBe('parent-session-alerts');
  expect(messages[0].body).toContain('IST');
});
it('sends self-tests only to the signed-in account and does not claim device delivery', async () => {
  vi.mocked(prisma.pushDevice.findMany).mockResolvedValue([
    { token: 'ExponentPushToken[self]', userId: 'me', updatedAt: now },
  ] as never);
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ data: [{ status: 'ok', id: 'receipt' }] }))),
  );
  expect(await sendPushTest('me')).toEqual({ accepted: true });
  expect(prisma.pushDevice.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userId: 'me' } }),
  );
  expect(prisma.pushReceipt.upsert).toHaveBeenCalledOnce();
});
it('reports absent registrations and invalid Firebase credentials', async () => {
  vi.mocked(prisma.pushDevice.findMany).mockResolvedValue([]);
  await expect(sendPushTest('me')).rejects.toMatchObject({ status: 409 });
  vi.mocked(prisma.pushDevice.findMany).mockResolvedValue([
    { token: 'ExponentPushToken[self]', userId: 'me', updatedAt: now },
  ] as never);
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ data: [{ status: 'error', details: { error: 'InvalidCredentials' } }] }),
        ),
      ),
  );
  await expect(sendPushTest('me')).rejects.toMatchObject({ code: 'PUSH_UNAVAILABLE' });
});
