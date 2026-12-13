import type { Prisma } from '../../generated/prisma/client.ts';
import { indiaCalendarDate } from '../../lib/age.ts';
import type { TokenPayload } from '../../lib/jwt.ts';
import { prisma } from '../../lib/prisma.ts';
import { isStaff } from '../../lib/roles.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { cursorArgs, paginate } from '../../utils/pagination.ts';
import { enqueuePost, scheduleSessionAlerts } from '../push/push.jobs.ts';
import { userSummarySelect } from '../users/users.select.ts';
import type { CreateLessonInput, ListLessonsQuery, UpdateLessonInput } from './lessons.schema.ts';

const toDate = (d: string) => new Date(`${d}T00:00:00.000Z`);

/** Card one-liner: the given summary, else the first line of the details, else the title. */
function summaryOf(summary: string | undefined, content: string | undefined, title: string) {
  if (summary) return summary;
  const line = content
    ?.split('\n')
    .map((l) => l.trim())
    .find(Boolean);
  return (line ?? title).slice(0, 300);
}

/** New apps send `subjects`; older ones a single `subject`. Store both in step. */
function subjectFields(subject?: string, subjects?: string[]) {
  const list = subjects ?? (subject ? [subject] : []);
  return { subjects: list, subject: list[0] ?? null };
}

/** A student's feed starts at sign-up, within their batch and shared content. */
export async function studentFeedScope(studentId: string) {
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: studentId },
    select: { batchId: true, createdAt: true },
  });
  const content = {
    createdAt: { gte: me.createdAt },
    OR: [{ batchId: null }, ...(me.batchId ? [{ batchId: me.batchId }] : [])],
  };
  return {
    content,
    lesson: { ...content, date: { gte: toDate(indiaCalendarDate(me.createdAt)) } },
  };
}

export async function visibilityFilter(viewer: TokenPayload, batchId?: string) {
  if (isStaff(viewer.role)) return batchId ? { batchId } : {};
  return (await studentFeedScope(viewer.sub)).lesson;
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

/**
 * Attendance for the session's day. Attendance is saved per day, so this is the class
 * (the session's batch, or everyone when it has no batch) on that date.
 * Mentors get the full register; students only the class totals (their own status is
 * `myAttendance`).
 */
async function sessionAttendance(
  viewer: TokenPayload,
  lesson: { date: Date; batchId: string | null },
) {
  const students = await prisma.user.findMany({
    where: { role: 'STUDENT', ...(lesson.batchId ? { batchId: lesson.batchId } : {}) },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      attendance: { where: { date: lesson.date }, select: { status: true } },
    },
    orderBy: { name: 'asc' },
  });
  const register = students.map(({ attendance, ...s }) => ({
    ...s,
    status: attendance[0]?.status ?? null,
  }));
  const count = (status: string) => register.filter((s) => s.status === status).length;
  return {
    total: register.length,
    marked: register.filter((s) => s.status).length,
    present: count('PRESENT'),
    late: count('LATE'),
    absent: count('ABSENT'),
    excused: count('EXCUSED'),
    students: isStaff(viewer.role) ? register : undefined,
  };
}

/** Lesson fields shared by the list and detail views, incl. tasks with the viewer's ticks. */
function lessonInclude(viewer: TokenPayload) {
  return {
    mentor: { select: userSummarySelect },
    batch: { select: { id: true, name: true } },
    _count: { select: { videos: true } },
    // First video doubles as the class cover image on the app.
    videos: {
      take: 1,
      orderBy: { createdAt: 'asc' },
      select: { id: true, title: true, url: true, thumbnailUrl: true },
    },
    tasks: {
      orderBy: { position: 'asc' },
      select: {
        id: true,
        title: true,
        details: true,
        dueDate: true,
        completions: { where: { studentId: viewer.sub }, select: { studentId: true } },
        submissions: { where: { studentId: viewer.sub }, select: { id: true, status: true } },
        _count: { select: { completions: true, submissions: true } },
      },
    },
  } satisfies Prisma.LessonInclude;
}

type TaskRow = {
  id: string;
  title: string;
  details: string | null;
  dueDate: Date | null;
  completions: { studentId: string }[];
  submissions: { id: string; status: 'SUBMITTED' | 'REVIEWED' }[];
  _count: { completions: number; submissions: number };
};

/** Students get `done`; mentors also see how many students finished each task. */
const shapeTasks = <T extends { tasks: TaskRow[] }>(lesson: T) => ({
  ...lesson,
  tasks: lesson.tasks.map((t) => ({
    id: t.id,
    title: t.title,
    details: t.details,
    dueDate: t.dueDate,
    done: t.submissions.length > 0 || t.completions.length > 0,
    doneCount: t._count.completions,
    /** The viewing student's proof, if they handed it in. */
    mySubmission: t.submissions[0] ?? null,
    /** How many students handed it in (for mentors). */
    submissionCount: t._count.submissions,
  })),
});

export const lessonsService = {
  async list(viewer: TokenPayload, { batchId, ...page }: ListLessonsQuery) {
    const rows = await prisma.lesson.findMany({
      where: await visibilityFilter(viewer, batchId),
      include: lessonInclude(viewer),
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      ...cursorArgs(page),
    });
    const { items, nextCursor } = paginate(rows, page.limit);
    return { items: await withMyAttendance(viewer, items.map(shapeTasks)), nextCursor };
  },

  async getById(viewer: TokenPayload, id: string) {
    const lesson = await prisma.lesson.findFirst({
      where: { id, ...(await visibilityFilter(viewer)) },
      include: { ...lessonInclude(viewer), videos: { orderBy: { createdAt: 'asc' } } },
    });
    if (!lesson) throw ApiError.notFound('Lesson');
    const [withAttendance] = await withMyAttendance(viewer, [shapeTasks(lesson)]);
    return { ...withAttendance, attendance: await sessionAttendance(viewer, lesson) };
  },

  create(
    mentorId: string,
    { date, tasks, startsAt, endsAt, subject, subjects, summary, ...data }: CreateLessonInput,
  ) {
    return prisma.$transaction(async (tx) => {
      const lesson = await tx.lesson.create({
        data: {
          ...data,
          summary: summaryOf(summary, data.content, data.title),
          ...subjectFields(subject, subjects),
          date: toDate(date),
          startsAt: startsAt ? new Date(startsAt) : undefined,
          endsAt: endsAt ? new Date(endsAt) : undefined,
          mentorId,
          tasks: { create: tasks.map((title, position) => ({ title, position })) },
        },
      });
      await enqueuePost(tx, 'CLASS_POSTED', lesson);
      await scheduleSessionAlerts(tx, lesson);
      return lesson;
    });
  },

  /** Any mentor (or the admin) can edit a session, like deleting it. */
  async update(
    id: string,
    { date, tasks, startsAt, endsAt, subject, subjects, summary, ...data }: UpdateLessonInput,
  ) {
    return prisma.$transaction(async (tx) => {
      // New details or title without a summary: refresh the card line from them.
      const refreshed =
        (summary ?? (data.content !== undefined || data.title))
          ? summaryOf(summary, data.content, data.title ?? '')
          : undefined;
      const { count } = await tx.lesson.updateMany({
        where: { id },
        data: {
          ...data,
          ...(refreshed ? { summary: refreshed } : {}),
          ...(subject !== undefined || subjects !== undefined
            ? subjectFields(subject, subjects)
            : {}),
          ...(date ? { date: toDate(date) } : {}),
          ...(startsAt !== undefined ? { startsAt: new Date(startsAt) } : {}),
          ...(endsAt !== undefined ? { endsAt: new Date(endsAt) } : {}),
        },
      });
      if (!count) throw ApiError.notFound('Lesson');
      if (tasks) {
        // Keep students' ticks on tasks whose title did not change; replace the rest.
        const existing = await tx.lessonTask.findMany({ where: { lessonId: id } });
        const keep = existing.filter((t) => tasks.includes(t.title));
        const keepTitles = new Set(keep.map((t) => t.title));
        await tx.lessonTask.deleteMany({
          where: { lessonId: id, id: { notIn: keep.map((t) => t.id) } },
        });
        await tx.lessonTask.createMany({
          data: tasks
            .map((title, position) => ({ lessonId: id, title, position }))
            .filter((t) => !keepTitles.has(t.title)),
        });
        for (const t of keep) {
          await tx.lessonTask.update({
            where: { id: t.id },
            data: { position: tasks.indexOf(t.title) },
          });
        }
      }
      const lesson = await tx.lesson.findUniqueOrThrow({ where: { id } });
      if (startsAt !== undefined || endsAt !== undefined) await scheduleSessionAlerts(tx, lesson);
      return lesson;
    });
  },

  /** A student ticks or unticks a task on a lesson they are allowed to see. */
  async setTaskDone(viewer: TokenPayload, taskId: string, done: boolean) {
    const task = await prisma.lessonTask.findFirst({
      where: { id: taskId, lesson: await visibilityFilter(viewer) },
      select: { id: true },
    });
    if (!task) throw ApiError.notFound('Task');
    if (done) {
      await prisma.taskCompletion.upsert({
        where: { taskId_studentId: { taskId, studentId: viewer.sub } },
        create: { taskId, studentId: viewer.sub },
        update: {},
      });
    } else {
      await prisma.taskCompletion.deleteMany({ where: { taskId, studentId: viewer.sub } });
    }
    return { taskId, done };
  },

  /** Any mentor can delete a session (they cover each other's classes); its videos and tasks go too. */
  async remove(id: string) {
    const { count } = await prisma.lesson.deleteMany({ where: { id } });
    if (!count) throw ApiError.notFound('Lesson');
  },
};
