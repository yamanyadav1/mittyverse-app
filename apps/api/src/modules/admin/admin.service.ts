import type { Role } from '../../generated/prisma/enums.ts';
import { hashPassword } from '../../lib/password.ts';
import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { privateUserSelect, publicUserSelect } from '../users/users.select.ts';

const DAY = 24 * 60 * 60 * 1000;
const PEOPLE: Role[] = ['STUDENT', 'MENTOR', 'PARENT'];

/** Attendance share (present + late) over the given records; null when nothing was marked. */
function rate(rows: { status: string; _count: { _all: number } }[]) {
  const total = rows.reduce((n, r) => n + r._count._all, 0);
  const came = rows
    .filter((r) => r.status === 'PRESENT' || r.status === 'LATE')
    .reduce((n, r) => n + r._count._all, 0);
  return total ? Math.round((came / total) * 100) : null;
}

export const adminService = {
  /** The whole makerspace at a glance. */
  async overview() {
    const since = new Date(Date.now() - 30 * DAY);
    const now = new Date();
    const [
      roles,
      batches,
      sessions30,
      attendance30,
      unpaid,
      toReview,
      recentUsers,
      recentLessons,
      liveLessons,
    ] = await Promise.all([
      prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
      prisma.batch.count(),
      prisma.lesson.count({ where: { date: { gte: since } } }),
      prisma.attendance.groupBy({
        by: ['status'],
        where: { date: { gte: since } },
        _count: { _all: true },
      }),
      prisma.fee.findMany({
        where: { status: { in: ['PENDING', 'OVERDUE'] } },
        select: { amount: true, studentId: true, dueDate: true },
      }),
      prisma.taskSubmission.count({ where: { status: 'SUBMITTED' } }),
      prisma.user.findMany({
        where: { role: { in: PEOPLE } },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: { id: true, name: true, role: true, avatarUrl: true, createdAt: true },
      }),
      prisma.lesson.findMany({
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: 5,
        select: {
          id: true,
          title: true,
          date: true,
          mentor: { select: { id: true, name: true } },
          batch: { select: { name: true } },
        },
      }),
      // Classes running right now (between their start and end time).
      prisma.lesson.findMany({
        where: { startsAt: { lte: now }, endsAt: { gte: now } },
        orderBy: { startsAt: 'asc' },
        select: {
          id: true,
          title: true,
          summary: true,
          topics: true,
          subject: true,
          subjects: true,
          date: true,
          startsAt: true,
          endsAt: true,
          mentor: { select: { id: true, name: true, avatarUrl: true } },
          batch: { select: { name: true } },
        },
      }),
    ]);
    const count = (role: Role) => roles.find((r) => r.role === role)?._count._all ?? 0;
    return {
      students: count('STUDENT'),
      mentors: count('MENTOR'),
      parents: count('PARENT'),
      batches,
      sessionsLast30Days: sessions30,
      attendanceRate30Days: rate(attendance30),
      feesDue: unpaid.reduce((n, f) => n + f.amount, 0),
      feesOverdue: unpaid.filter((f) => f.dueDate < now).reduce((n, f) => n + f.amount, 0),
      studentsWithDues: new Set(unpaid.map((f) => f.studentId)).size,
      submissionsToReview: toReview,
      recentUsers,
      recentLessons,
      liveLessons,
    };
  },

  /** Everyone (students, mentors, parents), newest first, with a small summary each. */
  async users({ role, search }: { role?: Role; search?: string }) {
    const users = await prisma.user.findMany({
      where: {
        role: role && PEOPLE.includes(role) ? role : { in: PEOPLE },
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ name: 'asc' }],
      take: 500,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
        batch: { select: { id: true, name: true } },
        _count: { select: { lessons: true, children: true, parents: true } },
      },
    });
    return users;
  },

  /** Everything about one person, depending on their role. */
  async user(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { ...publicUserSelect, ...privateUserSelect, parentCode: true, updatedAt: true },
    });
    if (!user || user.role === 'ADMIN') throw ApiError.notFound('User');
    const since = new Date(Date.now() - 30 * DAY);

    if (user.role === 'STUDENT') {
      const [all, last30, fees, parents, tasks, submissions, counts] = await Promise.all([
        prisma.attendance.groupBy({
          by: ['status'],
          where: { studentId: id },
          _count: { _all: true },
        }),
        prisma.attendance.groupBy({
          by: ['status'],
          where: { studentId: id, date: { gte: since } },
          _count: { _all: true },
        }),
        prisma.fee.findMany({
          where: { studentId: id },
          select: { amount: true, status: true, periodEnd: true },
        }),
        prisma.parentLink.findMany({
          where: { childId: id },
          select: { parent: { select: { id: true, name: true, email: true, avatarUrl: true } } },
        }),
        prisma.lessonTask.count({
          where: {
            lesson: {
              OR: [{ batchId: null }, ...(user.batch ? [{ batchId: user.batch.id }] : [])],
            },
          },
        }),
        prisma.taskSubmission.groupBy({
          by: ['status'],
          where: { studentId: id },
          _count: { _all: true },
        }),
        prisma.user.findUniqueOrThrow({
          where: { id },
          select: { _count: { select: { projects: true, gallery: true } } },
        }),
      ]);
      const sum = (f: (x: (typeof fees)[number]) => boolean) =>
        fees.filter(f).reduce((n, x) => n + x.amount, 0);
      const paidUntil = fees
        .filter((f) => f.status === 'PAID' && f.periodEnd)
        .reduce<Date | null>((m, f) => (!m || f.periodEnd! > m ? f.periodEnd : m), null);
      return {
        user,
        student: {
          attendance: {
            rate: rate(all),
            rate30Days: rate(last30),
            classes: all.reduce((n, r) => n + r._count._all, 0),
            absent: all.find((r) => r.status === 'ABSENT')?._count._all ?? 0,
          },
          fees: {
            due: sum((f) => f.status === 'PENDING' || f.status === 'OVERDUE'),
            paid: sum((f) => f.status === 'PAID'),
            paidUntil,
          },
          parents: parents.map((p) => p.parent),
          tasks: {
            total: tasks,
            submitted: submissions.reduce((n, s) => n + s._count._all, 0),
            checked: submissions.find((s) => s.status === 'REVIEWED')?._count._all ?? 0,
          },
          projects: counts._count.projects,
          gallery: counts._count.gallery,
        },
      };
    }

    if (user.role === 'MENTOR') {
      const [sessions, recent, videos, marked] = await Promise.all([
        prisma.lesson.count({ where: { mentorId: id } }),
        prisma.lesson.findMany({
          where: { mentorId: id },
          orderBy: [{ date: 'desc' }],
          take: 8,
          select: { id: true, title: true, date: true, batch: { select: { name: true } } },
        }),
        prisma.video.count({ where: { mentorId: id } }),
        prisma.attendance.count({ where: { markedById: id } }),
      ]);
      return {
        user,
        mentor: { sessions, recentSessions: recent, videos, attendanceMarked: marked },
      };
    }

    const children = await prisma.parentLink.findMany({
      where: { parentId: id },
      select: {
        child: {
          select: { id: true, name: true, avatarUrl: true, batch: { select: { name: true } } },
        },
      },
    });
    return { user, parent: { children: children.map((c) => c.child) } };
  },

  /** Set a new password for someone who forgot theirs. */
  async setPassword(id: string, password: string) {
    const user = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!user || user.role === 'ADMIN') throw ApiError.notFound('User');
    await prisma.user.update({
      where: { id },
      data: {
        passwordHash: await hashPassword(password),
        sessionVersion: { increment: 1 },
        pushDevices: { deleteMany: {} },
      },
    });
    return { ok: true };
  },

  /**
   * Remove a student or parent account and everything that belongs to it. Mentors are not
   * deleted here: their sessions, videos and attendance marks would go with them.
   */
  async remove(id: string) {
    const user = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!user || user.role === 'ADMIN') throw ApiError.notFound('User');
    if (user.role === 'MENTOR') {
      throw ApiError.badRequest(
        "Mentor accounts can't be deleted: their sessions and attendance records depend on them.",
      );
    }
    await prisma.user.delete({ where: { id } });
  },
};
