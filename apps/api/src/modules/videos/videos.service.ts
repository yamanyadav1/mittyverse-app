import type { TokenPayload } from '../../lib/jwt.ts';
import type { StoredFile } from '../../lib/storage.ts';
import { prisma } from '../../lib/prisma.ts';
import { isStaff } from '../../lib/roles.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { cursorArgs, paginate } from '../../utils/pagination.ts';
import { studentFeedScope } from '../lessons/lessons.service.ts';
import { enqueuePost } from '../push/push.jobs.ts';
import { userSummarySelect } from '../users/users.select.ts';
import type { CreateVideoInput, ListVideosQuery, UpdateVideoInput } from './videos.schema.ts';

export const videosService = {
  async list(viewer: TokenPayload, { batchId, ...page }: ListVideosQuery) {
    const studentScope = isStaff(viewer.role) ? null : await studentFeedScope(viewer.sub);
    const rows = await prisma.video.findMany({
      where: studentScope
        ? {
            ...studentScope.content,
            AND: [{ OR: [{ lessonId: null }, { lesson: studentScope.lesson }] }],
          }
        : batchId
          ? { OR: [{ batchId }, { batchId: null }] }
          : {},
      include: { mentor: { select: userSummarySelect } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...cursorArgs(page),
    });
    return paginate(rows, page.limit);
  },

  async create(mentorId: string, { url, thumbnailUrl }: StoredFile, input: CreateVideoInput) {
    let { batchId } = input;
    if (input.lessonId) {
      const lesson = await prisma.lesson.findUnique({ where: { id: input.lessonId } });
      if (!lesson) throw ApiError.badRequest('Lesson not found');
      batchId ??= lesson.batchId ?? undefined;
    }
    const { title, description, lessonId, topic } = input;
    return prisma.$transaction(async (tx) => {
      const video = await tx.video.create({
        data: { mentorId, url, thumbnailUrl, title, description, batchId, lessonId, topic },
      });
      await enqueuePost(tx, 'VIDEO_POSTED', video);
      return video;
    });
  },

  /** Any mentor (or the admin) can fix or remove a video, like sessions. */
  async update(id: string, { url, ...input }: UpdateVideoInput) {
    const video = await prisma.video.findUnique({ where: { id }, select: { url: true } });
    if (!video) throw ApiError.notFound('Video');
    // Uploaded files keep their file; only link videos (YouTube, Drive...) can point somewhere new.
    const uploaded = /res\.cloudinary\.com|\/uploads\/|\/api\/v1\/media\//.test(video.url);
    if (url && uploaded) throw ApiError.badRequest('An uploaded video cannot be changed to a link');
    return prisma.video.update({
      where: { id },
      data: { ...input, ...(url ? { url } : {}) },
      include: { mentor: { select: userSummarySelect } },
    });
  },

  async remove(id: string) {
    const { count } = await prisma.video.deleteMany({ where: { id } });
    if (!count) throw ApiError.notFound('Video');
  },
};
