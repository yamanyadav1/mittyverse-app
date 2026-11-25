import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { cursorArgs, paginate } from '../../utils/pagination.ts';
import { userSummarySelect } from '../users/users.select.ts';
import type { CreateVideoInput, ListVideosQuery } from './videos.schema.ts';

export const videosService = {
  async list({ batchId, ...page }: ListVideosQuery) {
    const rows = await prisma.video.findMany({
      // Videos without a batch are visible to everyone.
      where: batchId ? { OR: [{ batchId }, { batchId: null }] } : {},
      include: { mentor: { select: userSummarySelect } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...cursorArgs(page),
    });
    return paginate(rows, page.limit);
  },

  async create(mentorId: string, url: string, input: CreateVideoInput) {
    let { batchId } = input;
    if (input.lessonId) {
      const lesson = await prisma.lesson.findUnique({ where: { id: input.lessonId } });
      if (!lesson) throw ApiError.badRequest('Lesson not found');
      batchId ??= lesson.batchId ?? undefined;
    }
    const { title, description, lessonId } = input;
    return prisma.video.create({
      data: { mentorId, url, title, description, batchId, lessonId },
    });
  },

  async remove(mentorId: string, id: string) {
    const { count } = await prisma.video.deleteMany({ where: { id, mentorId } });
    if (!count) throw ApiError.notFound('Video');
  },
};
