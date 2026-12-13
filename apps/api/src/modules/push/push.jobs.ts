import type { Prisma } from '../../generated/prisma/client.ts';
import type { PushKind } from '../../generated/prisma/enums.ts';

const minute = 60_000;

export async function enqueuePost(
  tx: Prisma.TransactionClient,
  kind: 'CLASS_POSTED' | 'VIDEO_POSTED',
  post: { id: string; createdAt: Date },
) {
  await tx.pushJob.create({
    data: {
      id: `${post.id}:${kind}`,
      kind,
      ...(kind === 'CLASS_POSTED' ? { lessonId: post.id } : { videoId: post.id }),
      dueAt: post.createdAt,
      retryAt: post.createdAt,
      expiresAt: new Date(post.createdAt.getTime() + 60 * minute),
    },
  });
}

export async function scheduleSessionAlerts(
  tx: Prisma.TransactionClient,
  { id, startsAt, endsAt }: { id: string; startsAt: Date | null; endsAt: Date | null },
) {
  if (!startsAt || !endsAt || startsAt >= endsAt) return;

  const times: { kind: PushKind; dueAt: Date; expiresAt: Date }[] = [
    {
      kind: 'SESSION_ENDING',
      dueAt: new Date(Math.max(startsAt.getTime(), endsAt.getTime() - 15 * minute)),
      expiresAt: endsAt,
    },
    {
      kind: 'SESSION_ENDED',
      dueAt: endsAt,
      expiresAt: new Date(endsAt.getTime() + 15 * minute),
    },
  ];
  for (const { kind, dueAt, expiresAt } of times) {
    const jobId = `${id}:${kind}`;
    const timing = { dueAt, expiresAt, retryAt: dueAt };
    await tx.pushJob.upsert({
      where: { id: jobId },
      create: { id: jobId, kind, lessonId: id, ...timing },
      update: {},
    });
    // A title edit or the same schedule must not repeat a delivered alert.
    await tx.pushJob.updateMany({
      where: { id: jobId, OR: [{ dueAt: { not: dueAt } }, { expiresAt: { not: expiresAt } }] },
      data: { ...timing, claimedUntil: null, finishedAt: null, sentTokens: [] },
    });
  }
}
