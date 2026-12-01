import { randomInt } from 'node:crypto';

import { ADULT_AGE, ageOn } from '../../lib/age.ts';
import { assertEmailFree } from '../../lib/emails.ts';
import { hashPassword } from '../../lib/password.ts';
import { prisma } from '../../lib/prisma.ts';
import type { CreateChildInput } from '../auth/auth.schema.ts';
import { ApiError } from '../../utils/ApiError.ts';

// No 0/O or 1/I/L so codes are easy to read out loud and type.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

const newCode = () =>
  Array.from({ length: CODE_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/[\s-]/g, '');

const INVALID_CODE = 'This code is not valid. Ask your child to check it in their app.';

const childSelect = {
  id: true,
  name: true,
  avatarUrl: true,
  grade: true,
  school: true,
  batch: { select: { id: true, name: true } },
} as const;

const DAY = 24 * 60 * 60 * 1000;

export const parentsService = {
  /** The student's code for linking a parent; created the first time it is asked for. */
  async codeFor(studentId: string) {
    const me = await prisma.user.findUniqueOrThrow({
      where: { id: studentId },
      select: { parentCode: true },
    });
    if (me.parentCode) return { code: me.parentCode };
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newCode();
      const taken = await prisma.user.findUnique({ where: { parentCode: code } });
      if (taken) continue;
      await prisma.user.update({ where: { id: studentId }, data: { parentCode: code } });
      return { code };
    }
    throw new ApiError(500, 'Could not create a parent code, please try again', 'INTERNAL_ERROR');
  },

  /** The student a code belongs to, or a 400 if it doesn't match anyone. */
  async childForCode(rawCode: string) {
    const child = await prisma.user.findFirst({
      where: { parentCode: normalizeCode(rawCode), role: 'STUDENT' },
      select: { id: true, name: true },
    });
    if (!child) throw ApiError.badRequest(INVALID_CODE);
    return child;
  },

  /** Children of a parent, each with a small summary for the switcher and home screen. */
  async children(parentId: string) {
    const links = await prisma.parentLink.findMany({
      where: { parentId },
      orderBy: { createdAt: 'asc' },
      select: { child: { select: childSelect } },
    });
    const ids = links.map((l) => l.child.id);
    if (!ids.length) return [];

    const since = new Date(Date.now() - 30 * DAY);
    const [fees, attendance] = await Promise.all([
      prisma.fee.findMany({
        where: { studentId: { in: ids }, status: { in: ['PENDING', 'OVERDUE'] } },
        select: { studentId: true, amount: true },
      }),
      prisma.attendance.groupBy({
        by: ['studentId', 'status'],
        where: { studentId: { in: ids }, date: { gte: since } },
        _count: { _all: true },
      }),
    ]);

    return links.map(({ child }) => {
      const rows = attendance.filter((a) => a.studentId === child.id);
      const total = rows.reduce((n, r) => n + r._count._all, 0);
      const present = rows
        .filter((r) => r.status === 'PRESENT' || r.status === 'LATE')
        .reduce((n, r) => n + r._count._all, 0);
      return {
        ...child,
        feesDue: fees.filter((f) => f.studentId === child.id).reduce((n, f) => n + f.amount, 0),
        /** Last 30 days, null when nothing was marked yet. */
        attendanceRate: total ? Math.round((present / total) * 100) : null,
      };
    });
  },

  async link(parentId: string, code: string) {
    const child = await this.childForCode(code);
    await prisma.parentLink.upsert({
      where: { parentId_childId: { parentId, childId: child.id } },
      create: { parentId, childId: child.id },
      update: {},
    });
    return child;
  },

  /**
   * A parent makes the profile for a child under 18 (older students sign up
   * themselves and share their code). The child logs in with this email and password.
   */
  async createChild(
    parentId: string,
    { password, dateOfBirth, onboarding, ...input }: CreateChildInput,
  ) {
    if (ageOn(dateOfBirth) >= ADULT_AGE) {
      throw ApiError.badRequest(
        'Your child is 18 or older. They sign up as a Student themselves and share their parent code with you.',
      );
    }
    // The parent may use their own email: the child logs in on the Student tab.
    await assertEmailFree(input.email, 'STUDENT');
    // New students join the most recent batch until a mentor moves them.
    const batch = await prisma.batch.findFirst({ orderBy: { createdAt: 'desc' } });
    const child = await prisma.user.create({
      data: {
        ...onboarding,
        ...input,
        role: 'STUDENT',
        dateOfBirth: new Date(`${dateOfBirth}T00:00:00.000Z`),
        batchId: batch?.id,
        passwordHash: await hashPassword(password),
        parents: { create: { parentId } },
      },
      select: childSelect,
    });
    return child;
  },

  async unlink(parentId: string, childId: string) {
    const { count } = await prisma.parentLink.deleteMany({ where: { parentId, childId } });
    if (!count) throw ApiError.notFound('Child');
  },

  /** Parents linked to a student (shown in the student's settings). */
  async parentsOf(studentId: string) {
    const links = await prisma.parentLink.findMany({
      where: { childId: studentId },
      orderBy: { createdAt: 'asc' },
      select: { parent: { select: { id: true, name: true, email: true } } },
    });
    return links.map((l) => l.parent);
  },
};
