import type { TokenPayload } from '../../lib/jwt.ts';
import { prisma } from '../../lib/prisma.ts';
import { isStaff } from '../../lib/roles.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { visibilityFilter } from '../lessons/lessons.service.ts';
import { userSummarySelect } from '../users/users.select.ts';
import type { CreateTaskInput, ReviewInput, UpdateTaskInput } from './tasks.schema.ts';

const lessonSelect = {
  id: true,
  title: true,
  date: true,
  batch: { select: { id: true, name: true } },
} as const;

const fileSelect = { id: true, url: true, mediaType: true, createdAt: true } as const;

const toDue = (d?: string | null) => (d ? new Date(`${d}T23:59:59.000+05:30`) : null);

/** A task the viewer may see (students: their batch's lessons). */
async function findVisibleTask(viewer: TokenPayload, id: string) {
  const task = await prisma.lessonTask.findFirst({
    where: { id, lesson: await visibilityFilter(viewer) },
    include: { lesson: { select: lessonSelect } },
  });
  if (!task) throw ApiError.notFound('Task');
  return task;
}

export const tasksService = {
  /** Newest tasks first. Students get their own status; mentors get submission counts. */
  async list(viewer: TokenPayload) {
    const tasks = await prisma.lessonTask.findMany({
      where: { lesson: await visibilityFilter(viewer) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 150,
      include: {
        lesson: { select: lessonSelect },
        submissions: isStaff(viewer.role)
          ? { select: { id: true, status: true } }
          : { where: { studentId: viewer.sub }, select: { id: true, status: true } },
      },
    });
    return tasks.map(({ submissions, ...t }) => ({
      ...t,
      mySubmission: isStaff(viewer.role) ? null : (submissions[0] ?? null),
      submitted: isStaff(viewer.role) ? submissions.length : undefined,
      toReview: isStaff(viewer.role)
        ? submissions.filter((s) => s.status === 'SUBMITTED').length
        : undefined,
    }));
  },

  /**
   * One task. Students see their own submission; mentors see everyone's, plus the
   * students in the batch who have not handed it in yet.
   */
  async get(viewer: TokenPayload, id: string) {
    const task = await findVisibleTask(viewer, id);
    if (!isStaff(viewer.role)) {
      const mine = await prisma.taskSubmission.findUnique({
        where: { taskId_studentId: { taskId: id, studentId: viewer.sub } },
        include: { files: { select: fileSelect, orderBy: { createdAt: 'asc' } } },
      });
      return { ...task, mySubmission: mine };
    }
    const submissions = await prisma.taskSubmission.findMany({
      where: { taskId: id },
      orderBy: { updatedAt: 'desc' },
      include: {
        student: { select: userSummarySelect },
        files: { select: fileSelect, orderBy: { createdAt: 'asc' } },
      },
    });
    const done = new Set(submissions.map((s) => s.studentId));
    const pending = await prisma.user.findMany({
      where: {
        role: 'STUDENT',
        ...(task.lesson.batch ? { batchId: task.lesson.batch.id } : {}),
        id: { notIn: [...done] },
      },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, avatarUrl: true },
      take: 200,
    });
    return { ...task, submissions, pending };
  },

  async create({ lessonId, title, details, dueDate }: CreateTaskInput) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { _count: { select: { tasks: true } } },
    });
    if (!lesson) throw ApiError.badRequest('Session not found');
    return prisma.lessonTask.create({
      data: {
        lessonId,
        title,
        details: details || null,
        dueDate: toDue(dueDate),
        position: lesson._count.tasks,
      },
    });
  },

  async update(id: string, { dueDate, details, ...data }: UpdateTaskInput) {
    const { count } = await prisma.lessonTask.updateMany({
      where: { id },
      data: {
        ...data,
        ...(details !== undefined ? { details: details || null } : {}),
        ...(dueDate !== undefined ? { dueDate: toDue(dueDate) } : {}),
      },
    });
    if (!count) throw ApiError.notFound('Task');
    return prisma.lessonTask.findUniqueOrThrow({ where: { id } });
  },

  async remove(id: string) {
    const { count } = await prisma.lessonTask.deleteMany({ where: { id } });
    if (!count) throw ApiError.notFound('Task');
  },

  /**
   * A student hands in proof: the note and/or one more photo/video. Calling again adds
   * files and updates the note; a checked submission goes back to "submitted".
   */
  async submit(
    viewer: TokenPayload,
    taskId: string,
    note: string | undefined,
    file?: { url: string; mediaType: 'IMAGE' | 'VIDEO' },
  ) {
    await findVisibleTask(viewer, taskId);
    const submission = await prisma.taskSubmission.upsert({
      where: { taskId_studentId: { taskId, studentId: viewer.sub } },
      create: { taskId, studentId: viewer.sub, note: note || null },
      update: {
        ...(note !== undefined ? { note: note || null } : {}),
        status: 'SUBMITTED',
        reviewedAt: null,
      },
    });
    if (file) {
      const count = await prisma.submissionFile.count({ where: { submissionId: submission.id } });
      if (count >= 10) throw ApiError.badRequest('You can add up to 10 photos or videos');
      await prisma.submissionFile.create({ data: { submissionId: submission.id, ...file } });
    }
    return prisma.taskSubmission.findUniqueOrThrow({
      where: { id: submission.id },
      include: { files: { select: fileSelect, orderBy: { createdAt: 'asc' } } },
    });
  },

  async removeFile(studentId: string, fileId: string) {
    const { count } = await prisma.submissionFile.deleteMany({
      where: { id: fileId, submission: { studentId } },
    });
    if (!count) throw ApiError.notFound('File');
  },

  /** Student takes the whole submission back (e.g. handed in for the wrong task). */
  async withdraw(studentId: string, taskId: string) {
    const { count } = await prisma.taskSubmission.deleteMany({ where: { taskId, studentId } });
    if (!count) throw ApiError.notFound('Submission');
  },

  /** Mentor marks a submission checked (with optional feedback) or back to submitted. */
  async review(id: string, { reviewed, feedback }: ReviewInput) {
    const { count } = await prisma.taskSubmission.updateMany({
      where: { id },
      data: {
        status: reviewed ? 'REVIEWED' : 'SUBMITTED',
        reviewedAt: reviewed ? new Date() : null,
        ...(feedback !== undefined ? { feedback: feedback || null } : {}),
      },
    });
    if (!count) throw ApiError.notFound('Submission');
    return prisma.taskSubmission.findUniqueOrThrow({ where: { id } });
  },
};
