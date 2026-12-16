import { randomInt } from 'node:crypto';
import sharp from 'sharp';

import type { Prisma } from '../../generated/prisma/client.ts';
import { indiaCalendarDate } from '../../lib/age.ts';
import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';

type Family = { parentId: string; childId: string };
type Guest = { guestName: string; relationship: string; guestPhoto: string };
const details = {
  pickupChildPhoto: true,
  pickupParentPhoto: true,
  child: { select: { name: true, grade: true, batch: { select: { name: true } } } },
  parent: { select: { name: true, email: true } },
} as const;
const passFields = {
  id: true,
  code: true,
  delegated: true,
  expiresAt: true,
  collectedAt: true,
  guestName: true,
  relationship: true,
  guestPhoto: true,
} as const;

export function pickupDay(now: Date) {
  const day = indiaCalendarDate(now);
  return { day, expiresAt: new Date(Date.parse(day + 'T00:00:00+05:30') + 86_400_000) };
}

// Resize and strip metadata. These small portraits never go through public media storage.
export async function portrait(file?: Express.Multer.File) {
  if (!file) throw ApiError.badRequest('Choose a clear portrait first.');
  try {
    const image = sharp(file.buffer, { limitInputPixels: 40_000_000 });
    const info = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(info.format) || Math.min(info.height, info.width) < 80)
      throw new Error('Invalid portrait');
    const bytes = await image
      .rotate()
      .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();
    return 'data:image/jpeg;base64,' + bytes.toString('base64');
  } catch {
    throw ApiError.badRequest('Choose a clear JPG, PNG or WebP portrait (at least 80 × 80).');
  }
}

const missing = () => ApiError.forbidden('This child is not linked to your account.');
const closed = () =>
  ApiError.conflict(
    'This code is invalid, cancelled, expired or already used. Do not hand over the child.',
  );

// Serialize photo edits and issuance on this link. A second parent's concurrent
// request is also covered by the unique child/day constraint.
async function lockFamily(tx: Prisma.TransactionClient, { parentId, childId }: Family) {
  const rows = await tx.$queryRaw<{ parentId: string }[]>`
    SELECT "parentId" FROM "ParentLink" WHERE "parentId" = ${parentId}
    AND "childId" = ${childId} FOR UPDATE`;
  if (!rows.length) throw missing();
}

export async function getCard(family: Family) {
  const card = await prisma.parentLink.findUnique({
    where: { parentId_childId: family },
    select: details,
  });
  if (!card) throw missing();
  const now = new Date();
  const { day } = pickupDay(now);
  const pass = await prisma.pickupPass.findUnique({
    where: { dayKey: family.childId + ':' + day, expiresAt: { gt: now } },
    select: { parentId: true, ...passFields },
  });
  const otherParent = !!pass && pass.parentId !== family.parentId;
  return { ...card, day, otherParent, pass: otherParent ? null : pass };
}

export async function savePhoto(family: Family, who: 'parent' | 'child', photo: string) {
  await prisma.$transaction(async (tx) => {
    await lockFamily(tx, family);
    const active = await tx.pickupPass.findFirst({
      where: { ...family, expiresAt: { gt: new Date() }, code: { not: null } },
      select: { id: true },
    });
    if (active) throw ApiError.conflict('Cancel the current pass before changing photos.');
    await tx.parentLink.update({
      where: { parentId_childId: family },
      data: who === 'parent' ? { pickupParentPhoto: photo } : { pickupChildPhoto: photo },
      select: { parentId: true },
    });
  });
}

async function notifyStaff(
  tx: Prisma.TransactionClient,
  id: string,
  expiresAt: Date,
  cancelled = false,
) {
  const now = new Date();
  if (cancelled) await tx.pushJob.deleteMany({ where: { pickupId: id } });
  await tx.pushJob.create({
    data: {
      kind: 'PICKUP_CHANGED',
      id: id + (cancelled ? ':cancelled' : ':created'),
      pickupId: id,
      dueAt: now,
      retryAt: now,
      expiresAt: new Date(Math.min(expiresAt.getTime(), now.getTime() + 3600_000)),
    },
  });
}

export async function issue(family: Family, requestedDay: string, guest?: Guest) {
  return prisma.$transaction(async (tx) => {
    await lockFamily(tx, family);
    const link = await tx.parentLink.findUniqueOrThrow({
      where: { parentId_childId: family },
      select: { pickupParentPhoto: true, pickupChildPhoto: true },
    });
    if (!link.pickupChildPhoto || !link.pickupParentPhoto)
      throw ApiError.badRequest('Add both pickup card photos first.');
    const { day, expiresAt } = pickupDay(new Date());
    if (requestedDay !== day) throw ApiError.conflict('The date changed. Refresh the pickup card.');
    const dayKey = family.childId + ':' + day;
    if (await tx.pickupPass.findUnique({ where: { dayKey }, select: { id: true } }))
      throw ApiError.conflict('A pickup for this child is already active or completed today.');
    const pass = await tx.pickupPass.create({
      data: {
        ...family,
        ...guest,
        delegated: !!guest,
        dayKey,
        expiresAt,
        code: randomInt(100_000_000).toString().padStart(8, '0'),
      },
      select: { id: true },
    });
    if (guest) await notifyStaff(tx, pass.id, expiresAt);
    return pass;
  });
}

const cleared = { code: null, guestPhoto: null, guestName: null, relationship: null };
export async function cancel(family: Family, id: string) {
  await prisma.$transaction(async (tx) => {
    const now = new Date();
    const result = await tx.pickupPass.updateMany({
      where: { ...family, id, code: { not: null }, expiresAt: { gt: now } },
      data: { ...cleared, dayKey: null, cancelledAt: now },
    });
    if (!result.count) throw closed();
    const pass = await tx.pickupPass.findUniqueOrThrow({
      where: { id },
      select: { delegated: true, expiresAt: true },
    });
    if (pass.delegated) await notifyStaff(tx, id, pass.expiresAt, true);
  });
}

export async function notices() {
  const rows = await prisma.pickupPass.findMany({
    where: { delegated: true, expiresAt: { gt: new Date() } },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      updatedAt: true,
      collectedAt: true,
      cancelledAt: true,
      link: { select: { child: { select: { name: true, batch: { select: { name: true } } } } } },
    },
  });
  return rows.map(({ link, ...row }) => ({
    ...row,
    child: link.child.name.trim().split(/\s+/)[0],
    batch: link.child.batch?.name ?? null,
  }));
}

export async function checkPass(code: string) {
  const row = await prisma.pickupPass.findFirst({
    where: { code, expiresAt: { gt: new Date() } },
    select: { ...passFields, link: { select: details } },
  });
  if (!row) throw closed();
  const { link, ...pass } = row;
  return { ...link, pass };
}

export async function collect(id: string, code: string, staffId: string) {
  await prisma.$transaction(async (tx) => {
    const now = new Date();
    const result = await tx.pickupPass.updateMany({
      where: { id, code, expiresAt: { gt: now }, collectedAt: null, cancelledAt: null },
      data: { ...cleared, collectedAt: now, collectedById: staffId },
    });
    if (!result.count) throw closed();
    await tx.pushJob.deleteMany({ where: { pickupId: id } });
  });
}

export async function clearExpiredPasses(now: Date) {
  await prisma.pickupPass.updateMany({
    where: { expiresAt: { lte: now }, code: { not: null } },
    data: cleared,
  });
  await prisma.pickupPass.deleteMany({
    where: { expiresAt: { lt: new Date(now.getTime() - 30 * 86_400_000) } },
  });
}
