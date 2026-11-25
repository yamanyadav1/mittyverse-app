import type { Prisma } from '../../generated/prisma/client.ts';
import type { TokenPayload } from '../../lib/jwt.ts';
import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { cursorArgs, paginate } from '../../utils/pagination.ts';
import { userSummarySelect } from '../users/users.select.ts';
import type { CreateLessonInput, ListLessonsQuery, UpdateLessonInput } from './lessons.schema.ts';

const toDate = (d: string) => new Date(`${d}T00:00:00.000Z`);

/** Students only see lessons for their batch (plus lessons not tied to a batch). */
async function visibilityFilter(viewer: TokenPayload, batchId?: string) {
  if (viewer.role !== 'STUDENT') return batchId ? { batchId } : {};
  const me = await prisma.user.findUnique({ where: { id: viewer.sub }, select: { batchId: true } });
  return { OR: [{ batchId: null }, ...(me?.batchId ? [{ batchId: me.batchId }] : [])] };
}

/** Attach the viewing student's attendance for each lesson day ("Present ✓" on the card). */
async function withMyAttendance<T extends { date: Date }>(viewer: TokenPayload, lessons: T[]) {
  if (viewer.role !== 'STUDENT' || lessons.length === 0) {
    return lessons.map((l) => ({ ...l, myAttendance: null }));
  }
  const records = await prisma.attendance.findMany({
    where: { studentId: viewer.sub, date: { in: lessons.map((l) => l.date) } },
    select: { date: true, status: true },
  });
  const byDay = new Map(records.map((r) => [r.date.toISOString(), r.status]));
  return lessons.map((l) => ({ ...l, myAttendance: byDay.get(l.date.toISOString()) ?? null }));
}

const listInclude = {
  mentor: { select: userSummarySelect },
  batch: { select: { id: true, name: true } },
  _count: { select: { videos: true } },
} satisfies Prisma.LessonInclude;

export const lessonsService = {
  async list(viewer: TokenPayload, { batchId, ...page }: ListLessonsQuery) {
    const rows = await prisma.lesson.findMany({
      where: await visibilityFilter(viewer, batchId),
      include: listInclude,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      ...cursorArgs(page),
    });
    const { items, nextCursor } = paginate(rows, page.limit);
    return { items: await withMyAttendance(viewer, items), nextCursor };
  },

  async getById(viewer: TokenPayload, id: string) {
    const lesson = await prisma.lesson.findFirst({
      where: { id, ...(await visibilityFilter(viewer)) },
      include: { ...listInclude, videos: { orderBy: { createdAt: 'asc' } } },
    });
    if (!lesson) throw ApiError.notFound('Lesson');
    const [withAttendance] = await withMyAttendance(viewer, [lesson]);
    return withAttendance;
  },

  create(mentorId: string, { date, ...data }: CreateLessonInput) {
    return prisma.lesson.create({ data: { ...data, date: toDate(date), mentorId } });
  },

  async update(mentorId: string, id: string, { date, ...data }: UpdateLessonInput) {
    const { count } = await prisma.lesson.updateMany({
      where: { id, mentorId },
      data: { ...data, ...(date ? { date: toDate(date) } : {}) },
    });
    if (!count) throw ApiError.notFound('Lesson');
    return prisma.lesson.findUniqueOrThrow({ where: { id } });
  },

  async remove(mentorId: string, id: string) {
    const { count } = await prisma.lesson.deleteMany({ where: { id, mentorId } });
    if (!count) throw ApiError.notFound('Lesson');
  },
};
