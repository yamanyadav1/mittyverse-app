import { randomBytes, createHmac } from 'node:crypto';
import sharp from 'sharp';

import type { Prisma } from '../../generated/prisma/client.ts';
import { env } from '../../config/env.ts';
import { indiaCalendarDate } from '../../lib/age.ts';
import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';

type Family = { parentId: string; childId: string };
type Guest = { guestName: string; relationship: string; guestPhoto: string };
const details = {
  pickupName: true,
  pickupRelationship: true,
  pickupChildPhoto: true,
  pickupParentPhoto: true,
  child: { select: { name: true, grade: true, batch: { select: { name: true } } } },
  parent: { select: { name: true, email: true } },
} as const;
const passFields = {
  createdAt: true,
  cancelledAt: true,
  requestedById: true,
  approvedAt: true,
  familyNumber: true,
  id: true,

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
export async function portrait(file?: Express.Multer.File, crop?: string) {
  if (!file) throw ApiError.badRequest('Choose a clear portrait first.');
  try {
    const image = sharp(file.buffer, { limitInputPixels: 40_000_000 });
    const info = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(info.format) || Math.min(info.height, info.width) < 80)
      throw new Error('Invalid portrait');
    let prepared = image.rotate();
    if (crop) {
      const rect = JSON.parse(crop) as { x: number; y: number; width: number; height: number };
      if (
        !['x', 'y', 'width', 'height'].every(
          (key) =>
            typeof rect[key as keyof typeof rect] === 'number' &&
            Number.isFinite(rect[key as keyof typeof rect]),
        )
      )
        throw new Error('Invalid crop');
      if (
        rect.x < 0 ||
        rect.y < 0 ||
        rect.width <= 0 ||
        rect.height <= 0 ||
        rect.x + rect.width > 1.00001 ||
        rect.y + rect.height > 1.00001
      )
        throw new Error('Invalid crop');
      const oriented = await prepared.toBuffer({ resolveWithObject: true });
      const left = Math.round(rect.x * oriented.info.width);
      const top = Math.round(rect.y * oriented.info.height);
      const width = Math.min(
        oriented.info.width - left,
        Math.round(rect.width * oriented.info.width),
      );
      const height = Math.min(
        oriented.info.height - top,
        Math.round(rect.height * oriented.info.height),
      );
      if (width < 40 || height < 40) throw new Error('Crop too small');
      prepared = sharp(oriented.data).extract({ left, top, width, height });
    }
    const bytes = await prepared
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
    'This pickup request is invalid, cancelled, expired or already used. Do not hand over the child.',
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
    select: {
      ...details,
      createdAt: true,
      familyCards: {
        orderBy: { createdAt: 'asc' },
        select: { number: true, name: true, relationship: true, photo: true, childPhoto: true },
      },
    },
  });
  if (!card) throw missing();
  const now = new Date();
  const { day } = pickupDay(now);
  const pass = await prisma.pickupPass.findUnique({
    where: { dayKey: family.childId + ':' + day, expiresAt: { gt: now } },
    select: { parentId: true, ...passFields },
  });
  const otherParent = !!pass && pass.parentId !== family.parentId;
  return {
    ...card,
    pickupChildPhoto:
      card.pickupChildPhoto ??
      card.familyCards.find((member) => member.childPhoto)?.childPhoto ??
      null,
    parentNumber: parentNumber(family, card.createdAt),
    day,
    otherParent,
    pass: otherParent ? null : pass,
    history: await prisma.pickupPass.findMany({
      where: { ...family, OR: [{ collectedAt: { not: null } }, { cancelledAt: { not: null } }] },
      orderBy: { updatedAt: 'desc' },
      select: passFields,
    }),
  };
}

export async function savePhoto(family: Family, who: 'parent' | 'child', photo: string) {
  await prisma.$transaction(async (tx) => {
    await lockFamily(tx, family);
    const active = await tx.pickupPass.findFirst({
      where: { ...family, expiresAt: { gt: new Date() }, cancelledAt: null, collectedAt: null },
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

async function notifyPickup(
  tx: Prisma.TransactionClient,
  id: string,
  expiresAt: Date,
  event: 'cancelled' | 'requested' | 'approved',
) {
  const now = new Date();
  await tx.pushJob.deleteMany({ where: { pickupId: id } });
  await tx.pushJob.create({
    data: {
      kind: 'PICKUP_CHANGED',
      id: id + ':' + event,
      pickupId: id,
      dueAt: now,
      retryAt: now,
      expiresAt: new Date(Math.min(expiresAt.getTime(), now.getTime() + 3600_000)),
    },
  });
}

export async function requestVisitor(
  family: Family,
  requestedDay: string,
  guest: Guest,
  requestedById: string,
) {
  return prisma.$transaction(async (tx) => {
    await lockFamily(tx, family);
    const { day, expiresAt } = pickupDay(new Date());
    if (requestedDay !== day) throw ApiError.conflict('The date changed. Refresh the pickup card.');
    const dayKey = family.childId + ':' + day;
    if (await tx.pickupPass.findUnique({ where: { dayKey }, select: { id: true } }))
      throw ApiError.conflict('A pickup for this child is already active or completed today.');
    const pass = await tx.pickupPass.create({
      data: {
        ...family,
        ...guest,
        delegated: true,
        dayKey,
        expiresAt,
        requestedById,
      },
      select: { id: true },
    });
    await notifyPickup(tx, pass.id, expiresAt, 'requested');
    return pass;
  });
}

const cleared = { code: null, guestPhoto: null, guestName: null, relationship: null };
export async function cancel(family: Family, id: string) {
  await prisma.$transaction(async (tx) => {
    const now = new Date();
    const result = await tx.pickupPass.updateMany({
      where: { ...family, id, collectedAt: null, cancelledAt: null, expiresAt: { gt: now } },
      data: { code: null, dayKey: null, cancelledAt: now },
    });
    if (!result.count) throw closed();
    const pass = await tx.pickupPass.findUniqueOrThrow({
      where: { id },
      select: { delegated: true, expiresAt: true },
    });
    if (pass.delegated) await notifyPickup(tx, id, pass.expiresAt, 'cancelled');
  });
}

export async function notices(parentId?: string) {
  const rows = await prisma.pickupPass.findMany({
    where: {
      delegated: true,
      expiresAt: { gt: new Date() },
      ...(parentId ? { parentId, requestedById: { not: null } } : {}),
    },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      childId: true,
      requestedById: true,
      approvedAt: true,
      updatedAt: true,
      collectedAt: true,
      cancelledAt: true,
      link: { select: { child: { select: { name: true, batch: { select: { name: true } } } } } },
    },
  });
  return rows.map(({ link, requestedById, ...row }) => ({
    ...row,
    visitor: !!requestedById,
    child: link.child.name.trim().split(/\s+/)[0],
    batch: link.child.batch?.name ?? null,
  }));
}

export async function clearExpiredPasses(now: Date) {
  await prisma.pickupPass.updateMany({
    where: {
      expiresAt: { lte: now },
      cancelledAt: null,
      collectedAt: null,
      OR: [{ code: { not: null } }, { guestPhoto: { not: null } }],
    },
    data: cleared,
  });
  await prisma.pickupPass.deleteMany({
    where: { expiresAt: { lt: new Date(now.getTime() - 30 * 86_400_000) } },
  });
}

// Bind the primary ID to this link, including when an account is unlinked and relinked.
function parentNumber(family: Family, createdAt: Date) {
  return (
    'P' +
    createHmac('sha256', env.JWT_SECRET)
      .update(JSON.stringify(['pickup', family.parentId, family.childId, createdAt]))
      .digest('hex')
      .slice(0, 10)
      .toUpperCase()
  );
}

export async function addMember(
  family: Family,
  guest: Guest & { childPhoto?: string },
  number?: string,
) {
  return prisma.$transaction(async (tx) => {
    await lockFamily(tx, family);
    const link = await tx.parentLink.findUniqueOrThrow({
      where: { parentId_childId: family },
      select: { pickupChildPhoto: true, pickupParentPhoto: true },
    });
    if (number) {
      const updated = await tx.familyPickupCard.updateMany({
        where: { ...family, number },
        data: {
          name: guest.guestName,
          relationship: guest.relationship,
          photo: guest.guestPhoto,
          ...(guest.childPhoto ? { childPhoto: guest.childPhoto } : {}),
        },
      });
      if (!updated.count) throw ApiError.notFound('Family card');
      return { number };
    }
    const childPhoto =
      guest.childPhoto ??
      link.pickupChildPhoto ??
      (
        await tx.familyPickupCard.findFirst({
          where: family,
          orderBy: { createdAt: 'asc' },
          select: { childPhoto: true },
        })
      )?.childPhoto;
    if (!childPhoto) throw ApiError.badRequest('Add a child photo first.');
    return tx.familyPickupCard.create({
      data: {
        ...family,
        number: 'F' + randomBytes(5).toString('hex').toUpperCase(),
        childPhoto,
        name: guest.guestName,
        relationship: guest.relationship,
        photo: guest.guestPhoto,
      },
      select: { number: true },
    });
  });
}

export async function revokeMember(family: Family, number: string) {
  await prisma.$transaction(async (tx) => {
    await lockFamily(tx, family);
    const removed = await tx.familyPickupCard.deleteMany({ where: { ...family, number } });
    if (!removed.count) throw ApiError.notFound('Family card');
  });
}

export async function pickupDesk(childId: string) {
  const now = new Date();
  const { day } = pickupDay(now);
  const student = await prisma.user.findFirst({
    where: { id: childId, role: 'STUDENT' },
    select: { parents: { select: { parent: { select: { id: true, name: true } } } } },
  });
  if (!student) throw ApiError.notFound('Student');
  const current = await prisma.pickupPass.findUnique({
    where: { dayKey: childId + ':' + day, expiresAt: { gt: now } },
    select: {
      id: true,
      requestedById: true,
      approvedAt: true,
      collectedAt: true,
      guestName: true,
      relationship: true,
      guestPhoto: true,
      link: { select: { parent: { select: { name: true } }, pickupChildPhoto: true } },
    },
  });
  return {
    day,
    parents: student.parents.map((p) => p.parent),
    history: await prisma.pickupPass.findMany({
      where: { childId, OR: [{ collectedAt: { not: null } }, { cancelledAt: { not: null } }] },
      orderBy: { updatedAt: 'desc' },
      select: passFields,
    }),
    active: current
      ? {
          id: current.id,
          collectedAt: current.collectedAt,
          visitor:
            current.requestedById && !current.collectedAt
              ? {
                  approvedAt: current.approvedAt,
                  photo: current.guestPhoto,
                  name: current.guestName,
                  relationship: current.relationship,
                  parent: current.link.parent.name,
                  childPhoto: current.link.pickupChildPhoto,
                }
              : null,
        }
      : null,
  };
}

export async function approveVisitor(family: Family, id: string) {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const updated = await tx.pickupPass.updateMany({
      where: {
        ...family,
        id,
        requestedById: { not: null },
        approvedAt: null,
        cancelledAt: null,
        collectedAt: null,
        expiresAt: { gt: now },
        dayKey: family.childId + ':' + pickupDay(now).day,
      },
      data: { approvedAt: now },
    });
    if (!updated.count) throw ApiError.conflict('This request is no longer pending.');
    await notifyPickup(tx, id, pickupDay(now).expiresAt, 'approved');
  });
}

export async function collectVisitor(childId: string, id: string, staffId: string) {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const result = await tx.pickupPass.updateMany({
      where: {
        id,
        childId,
        dayKey: childId + ':' + pickupDay(now).day,
        requestedById: { not: null },
        approvedAt: { not: null },
        collectedAt: null,
        cancelledAt: null,
        expiresAt: { gt: now },
      },
      data: { code: null, collectedAt: now, collectedById: staffId },
    });
    if (!result.count)
      throw ApiError.conflict('No active parent approval. Do not hand over the child.');
    await tx.pushJob.deleteMany({ where: { pickupId: id } });
  });
}

// Both lookup and handover resolve the presented number on the server.
// A screenshot of a deleted ID cannot be used for collection.
export async function familyLookup(
  childId: string,
  number: string,
  confirmation?: { staffId: string; revision: string },
) {
  return prisma.$transaction(async (tx) => {
    const owner = number.startsWith('P')
      ? (
          await tx.parentLink.findMany({
            where: { childId },
            select: { parentId: true, childId: true, createdAt: true },
          })
        ).find((l) => parentNumber(l, l.createdAt) === number)
      : await tx.familyPickupCard.findUnique({
          where: { number, childId },
          select: { parentId: true },
        });
    const invalid = () =>
      ApiError.conflict(
        'This ID is not valid for this child. Check the number or request parent approval.',
      );
    if (!owner) throw invalid();
    const family = { childId, parentId: owner.parentId };
    await lockFamily(tx, family);
    const link = await tx.parentLink.findUniqueOrThrow({
      where: { parentId_childId: family },
      select: {
        pickupChildPhoto: true,
        pickupParentPhoto: true,
        child: details.child,
        createdAt: true,
        pickupName: true,
        pickupRelationship: true,
      },
    });
    const parent = await tx.user.findUniqueOrThrow({
      where: { id: family.parentId },
      select: { name: true },
    });
    const member =
      parentNumber(family, link.createdAt) === number
        ? {
            name: link.pickupName ?? parent.name,
            relationship: link.pickupRelationship ?? 'Parent',
            photo: link.pickupParentPhoto,
          }
        : await tx.familyPickupCard.findUnique({
            where: { ...family, number },
            select: { name: true, relationship: true, photo: true, childPhoto: true },
          });
    const childPhoto =
      member && 'childPhoto' in member
        ? (member.childPhoto ?? link.pickupChildPhoto)
        : link.pickupChildPhoto;
    if (!member?.photo || !childPhoto) throw invalid();
    const now = new Date();
    const { day, expiresAt } = pickupDay(now);
    const dayKey = childId + ':' + day;
    if (await tx.pickupPass.findUnique({ where: { dayKey }, select: { id: true } }))
      throw ApiError.conflict('There is already an active or completed pickup for this child.');
    const identity = {
      child: link.child,
      childPhoto,
      parentName: parent.name,
      member,
      number,
    };
    const revision = createHmac('sha256', env.JWT_SECRET)
      .update(JSON.stringify([dayKey, identity]))
      .digest('hex');
    if (confirmation) {
      if (confirmation.revision !== revision)
        throw ApiError.conflict('The card changed. Verify it again.');
      await tx.pickupPass.create({
        data: {
          ...family,
          dayKey,
          expiresAt,
          familyNumber: number,
          delegated: false,
          collectedById: confirmation.staffId,
          collectedAt: now,
        },
      });
    }
    return { ...identity, revision };
  });
}

export async function saveParentCard(
  family: Family,
  photos: { parentPhoto?: string; childPhoto?: string; guestName?: string; relationship?: string },
) {
  await prisma.$transaction(async (tx) => {
    await lockFamily(tx, family);
    const active = await tx.pickupPass.findFirst({
      where: { ...family, expiresAt: { gt: new Date() }, collectedAt: null, cancelledAt: null },
      select: { id: true },
    });
    if (active)
      throw ApiError.conflict('Finish or cancel the active pickup before editing this card.');
    const current = await tx.parentLink.findUniqueOrThrow({
      where: { parentId_childId: family },
      select: { pickupParentPhoto: true, pickupChildPhoto: true },
    });
    const childPhoto =
      photos.childPhoto ??
      current.pickupChildPhoto ??
      (
        await tx.familyPickupCard.findFirst({
          where: family,
          orderBy: { createdAt: 'asc' },
          select: { childPhoto: true },
        })
      )?.childPhoto;
    if (!(photos.parentPhoto ?? current.pickupParentPhoto) || !childPhoto)
      throw ApiError.badRequest('Add both photos before saving.');
    await tx.parentLink.update({
      where: { parentId_childId: family },
      data: {
        ...(photos.guestName ? { pickupName: photos.guestName } : {}),
        ...(photos.relationship ? { pickupRelationship: photos.relationship } : {}),
        ...(photos.parentPhoto ? { pickupParentPhoto: photos.parentPhoto } : {}),
        ...(childPhoto ? { pickupChildPhoto: childPhoto } : {}),
      },
      select: { parentId: true },
    });
  });
}

export async function revokeParentCard(family: Family) {
  await prisma.$transaction(async (tx) => {
    await lockFamily(tx, family);
    await tx.parentLink.update({
      where: { parentId_childId: family },
      data: { pickupParentPhoto: null, pickupName: null, pickupRelationship: null },
    });
  });
}
