import { env } from '../../config/env.ts';
import type { Prisma } from '../../generated/prisma/client.ts';
import { logger } from '../../lib/logger.ts';
import { prisma } from '../../lib/prisma.ts';
import { indiaCalendarDate } from '../../lib/age.ts';
import { clearExpiredPasses } from '../pickups/pickup.service.ts';
import { ApiError } from '../../utils/ApiError.ts';

const minute = 60_000;
const clock = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});
const include = {
  lesson: true,
  video: { include: { lesson: true } },
  pickup: {
    select: {
      cancelledAt: true,
      collectedAt: true,
      requestedById: true,
      approvedAt: true,
      parentId: true,
    },
  },
} as const;
type Job = Prisma.PushJobGetPayload<{ include: typeof include }>;
type ExpoResult = { status: 'ok' | 'error'; id?: string; details?: { error?: string } };

/** Invert the same creation date, class date and batch rules as the student feed. */
function eligibleStudents(post: { batchId: string | null; createdAt: Date }, classDate?: Date) {
  const day = classDate?.toISOString().slice(0, 10);
  const dayEnd = day && new Date(`${day}T23:59:59.999+05:30`);
  return {
    role: 'STUDENT',
    batchId: post.batchId ?? { not: null },
    createdAt: { lte: dayEnd && dayEnd < post.createdAt ? dayEnd : post.createdAt },
  } satisfies Prisma.UserWhereInput;
}

export function messageFor(job: Job, now: Date) {
  if (job.kind === 'PICKUP_CHANGED') {
    if (!job.pickup || job.pickup.collectedAt) return null;
    if (job.pickup.requestedById && !job.pickup.cancelledAt && !job.pickup.approvedAt) {
      return {
        audience: { id: job.pickup.parentId, role: 'PARENT' } satisfies Prisma.UserWhereInput,
        title: 'Pickup approval needed',
        body: 'Open your pickup card to review the visitor.',
        channelId: 'parent-session-alerts',
      };
    }
    return {
      audience: { role: { in: ['MENTOR', 'ADMIN'] } } satisfies Prisma.UserWhereInput,
      title: job.pickup.cancelledAt
        ? 'Pickup cancelled'
        : job.pickup.approvedAt
          ? 'Parent approved pickup'
          : 'New pickup authorization',
      body: 'Open Mittyverse to check today’s pickups.',
      channelId: 'staff-pickups',
    };
  }
  if (job.kind === 'CLASS_POSTED' && job.lesson) {
    return {
      audience: eligibleStudents(job.lesson, job.lesson.date),
      title: 'New class posted',
      body: job.lesson.title,
      channelId: 'student-activity',
    };
  }
  if (job.kind === 'VIDEO_POSTED' && job.video) {
    const { video } = job;
    const audience = eligibleStudents(video);
    return {
      audience: video.lesson
        ? { AND: [audience, eligibleStudents(video.lesson, video.lesson.date)] }
        : audience,
      title: 'New class video',
      body: video.lesson ? `${video.title} · ${video.lesson.title}` : video.title,
      channelId: 'student-activity',
    };
  }
  const lesson = job.lesson;
  if (!lesson?.startsAt || !lesson.endsAt || lesson.startsAt >= lesson.endsAt) return null;
  const ending = job.kind === 'SESSION_ENDING';
  const remaining = lesson.endsAt.getTime() - now.getTime();
  if (ending ? remaining <= 0 || remaining > 15 * minute || lesson.startsAt > now : remaining > 0)
    return null;
  const range = `${clock.formatRange(lesson.startsAt, lesson.endsAt)} IST`;
  const status = ending ? `Ends in about ${Math.ceil(remaining / minute)} min.` : 'Session ended.';
  return {
    audience: {
      role: 'PARENT',
      children: { some: { child: eligibleStudents(lesson, lesson.date) } },
    } satisfies Prisma.UserWhereInput,
    title: ending ? 'Session ending soon' : 'Session ended',
    body: `${lesson.title} · ${range}\n${status}`,
    channelId: 'parent-session-alerts',
  };
}

async function expoRequest<T>(path: 'send' | 'getReceipts', body: unknown): Promise<T> {
  const response = await fetch(`https://exp.host/--/api/v2/push/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(env.EXPO_PUSH_ACCESS_TOKEN
        ? { Authorization: `Bearer ${env.EXPO_PUSH_ACCESS_TOKEN}` }
        : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Expo push ${path} returned HTTP ${response.status}`);
  const result = (await response.json()) as { data?: T };
  if (!result.data) throw new Error(`Expo push ${path} returned no data`);
  return result.data;
}

export async function sendJob(job: Job, claimedUntil: Date) {
  const now = new Date();
  const message = messageFor(job, now);
  if (!message) return false;
  const { audience, ...content } = message;
  const devices = await prisma.pushDevice.findMany({
    where: { user: audience, token: { notIn: job.sentTokens } },
    orderBy: { token: 'asc' },
    take: 100,
  });
  if (!devices.length) return false;

  const parentChildren = new Map<string, string[]>();
  if ((job.kind === 'SESSION_ENDING' || job.kind === 'SESSION_ENDED') && job.lesson) {
    const links = await prisma.parentLink.findMany({
      where: {
        parentId: { in: devices.map((device) => device.userId) },
        child: eligibleStudents(job.lesson, job.lesson.date),
      },
      select: { parentId: true, child: { select: { name: true } } },
    });
    for (const link of links)
      parentChildren.set(link.parentId, [
        ...(parentChildren.get(link.parentId) ?? []),
        link.child.name,
      ]);
  }

  const tickets = await expoRequest<ExpoResult[]>(
    'send',
    devices.map(({ token, userId }) => ({
      ...content,
      ...(parentChildren.has(userId)
        ? { body: `${parentChildren.get(userId)!.join(', ')} · ${content.body}` }
        : {}),
      data: {
        kind: job.kind,
        ...(job.lesson ? { lessonId: job.lesson.id } : {}),
        ...(job.video ? { videoId: job.video.id } : {}),
      },
      to: token,
      priority: 'high',
      sound: 'default',
      expiration: Math.floor(job.expiresAt.getTime() / 1000),
    })),
  );
  if (tickets.length !== devices.length) throw new Error('Unexpected Expo push ticket count');
  const receipts = [];
  const handled = [];
  for (const [index, device] of devices.entries()) {
    const ticket = tickets[index];
    if (!ticket) throw new Error('Missing Expo push ticket');
    if (ticket.status === 'ok' && ticket.id) {
      receipts.push({
        id: ticket.id,
        token: device.token,
        deviceUpdatedAt: device.updatedAt,
        checkAt: new Date(Date.now() + 15 * minute),
      });
    } else if (ticket.details?.error === 'DeviceNotRegistered') {
      await prisma.pushDevice.deleteMany({
        where: { token: device.token, updatedAt: device.updatedAt },
      });
    } else {
      logger.warn({ code: ticket.details?.error, kind: job.kind }, 'Push ticket rejected');
      if (ticket.details?.error !== 'DeviceNotRegistered') continue;
    }
    handled.push(device.token);
  }
  await prisma.$transaction([
    ...receipts.map((receipt) =>
      prisma.pushReceipt.upsert({ where: { id: receipt.id }, create: receipt, update: {} }),
    ),
    prisma.pushJob.updateMany({
      where: { id: job.id, claimedUntil },
      data: { sentTokens: { push: handled } },
    }),
  ]);
  return devices.length === 100 || handled.length !== devices.length;
}

/** Explicit self-test only: never accepts a destination token or another user's ID. */
export async function sendPushTest(userId: string) {
  const devices = await prisma.pushDevice.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    take: 1,
  });
  const device = devices[0];
  if (!device) throw ApiError.conflict('Enable phone notifications on this phone first.');
  let tickets: ExpoResult[];
  try {
    tickets = await expoRequest<ExpoResult[]>('send', [
      {
        to: device.token,
        title: 'Mittyverse notifications',
        body: 'This phone is ready for class and pickup alerts.',
        channelId: 'student-activity',
        sound: 'default',
        priority: 'high',
        ttl: 60,
        data: { kind: 'TEST' },
      },
    ]);
  } catch {
    throw new ApiError(
      503,
      'Notification service is unavailable. Please try again later.',
      'PUSH_UNAVAILABLE',
    );
  }
  const ticket = tickets[0];
  if (ticket?.details?.error === 'DeviceNotRegistered') {
    await prisma.pushDevice.deleteMany({
      where: { token: device.token, userId, updatedAt: device.updatedAt },
    });
    throw ApiError.conflict('This phone registration expired. Enable notifications again.');
  }
  if (ticket?.status !== 'ok' || !ticket.id)
    throw new ApiError(
      503,
      'Phone push setup is incomplete. Please contact Mittyverse.',
      'PUSH_UNAVAILABLE',
    );
  await prisma.pushReceipt.upsert({
    where: { id: ticket.id },
    create: {
      id: ticket.id,
      token: device.token,
      deviceUpdatedAt: device.updatedAt,
      checkAt: new Date(Date.now() + 15 * minute),
    },
    update: {},
  });
  return { accepted: true };
}

async function checkReceipts(now: Date) {
  const rows = await prisma.pushReceipt.findMany({ where: { checkAt: { lte: now } }, take: 100 });
  if (!rows.length) return;
  const receipts = await expoRequest<Record<string, ExpoResult>>('getReceipts', {
    ids: rows.map(({ id }) => id),
  });
  for (const row of rows) {
    const receipt = receipts[row.id];
    if (!receipt && now.getTime() - row.checkAt.getTime() < 45 * minute) continue;
    const code = receipt?.details?.error;
    if (code === 'DeviceNotRegistered') {
      await prisma.pushDevice.deleteMany({
        where: { token: row.token, updatedAt: row.deviceUpdatedAt },
      });
    } else if (receipt?.status === 'error') {
      logger.warn({ code }, 'Push delivery rejected');
    }
    await prisma.pushReceipt.deleteMany({ where: { id: row.id } });
  }
}

let lastPickupCleanup = '';
async function dispatchDueJobs() {
  const now = new Date();
  const today = indiaCalendarDate(now);
  if (today !== lastPickupCleanup) {
    await clearExpiredPasses(now);
    await prisma.revokedSession.deleteMany({ where: { expiresAt: { lt: now } } });
    lastPickupCleanup = today;
  }
  const available = {
    finishedAt: null,
    expiresAt: { gt: now },
    retryAt: { lte: now },
    OR: [{ claimedUntil: null }, { claimedUntil: { lte: now } }],
  };
  const jobs = await prisma.pushJob.findMany({
    where: available,
    orderBy: { retryAt: 'asc' },
    take: 25,
  });
  for (const { id } of jobs) {
    const claimedUntil = new Date(Date.now() + 2 * minute);
    const claim = await prisma.pushJob.updateMany({
      where: { id, ...available },
      data: { claimedUntil },
    });
    if (!claim.count) continue;
    const job = await prisma.pushJob.findFirst({ where: { id, claimedUntil }, include });
    if (!job || job.expiresAt.getTime() <= Date.now()) continue;
    let retry = false;
    try {
      retry = await sendJob(job, claimedUntil);
    } catch (error) {
      logger.warn({ err: error, kind: job.kind }, 'Push delivery will retry');
      retry = true;
    }
    await prisma.pushJob.updateMany({
      where: { id, claimedUntil },
      data: {
        claimedUntil: null,
        ...(retry
          ? { retryAt: new Date(Date.now() + 30_000) }
          : { finishedAt: new Date(), sentTokens: [] }),
      },
    });
  }
  await checkReceipts(now);
  await prisma.pushJob.deleteMany({
    where: { expiresAt: { lt: new Date(now.getTime() - 86_400_000) } },
  });
}

export function startPushWorker() {
  let active: Promise<void> | undefined;
  const tick = () => {
    active ??= dispatchDueJobs()
      .catch((error: unknown) => logger.error({ err: error }, 'Push worker failed'))
      .finally(() => {
        active = undefined;
      });
  };
  const timer = setInterval(tick, 30_000);
  timer.unref();
  tick();
  return () => {
    clearInterval(timer);
    return active;
  };
}
