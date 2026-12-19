import { isStaff } from '../../lib/roles.ts';
import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { cursorArgs, paginate } from '../../utils/pagination.ts';
import { userSummarySelect } from '../users/users.select.ts';
import type { CreateGalleryInput, ListGalleryQuery, UpdateGalleryInput } from './gallery.schema.ts';
import type { TokenPayload } from '../../lib/jwt.ts';
import { projectVisibilityFilter } from '../projects/projects.service.ts';

export function galleryVisibilityFilter(viewer: TokenPayload) {
  return {
    OR: [
      { userId: viewer.sub },
      ...(isStaff(viewer.role) ? [{ projectId: null }] : []),
      { project: projectVisibilityFilter(viewer) },
    ],
  };
}

export const galleryService = {
  async list(viewer: TokenPayload, { userId, type, ...page }: ListGalleryQuery) {
    const rows = await prisma.galleryItem.findMany({
      where: {
        ...(userId ? { userId } : {}),
        ...(type ? { mediaType: type } : {}),
        ...galleryVisibilityFilter(viewer),
      },
      include: { user: { select: userSummarySelect } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...cursorArgs(page),
    });
    return paginate(rows, page.limit);
  },

  async create(
    userId: string,
    media: { url: string; mediaType: 'IMAGE' | 'VIDEO' },
    { caption, projectId }: CreateGalleryInput,
  ) {
    if (projectId) {
      const project = await prisma.project.findFirst({ where: { id: projectId, userId } });
      if (!project) throw ApiError.badRequest('Project not found');
    }
    return prisma.galleryItem.create({ data: { userId, ...media, caption, projectId } });
  },

  /** Owners can change the caption of their own photo or video. */
  async update(userId: string, id: string, { caption }: UpdateGalleryInput) {
    const { count } = await prisma.galleryItem.updateMany({
      where: { id, userId },
      data: { caption: caption || null },
    });
    if (!count) throw ApiError.notFound('Photo');
    return prisma.galleryItem.findUniqueOrThrow({ where: { id } });
  },

  async remove(userId: string, id: string) {
    const { count } = await prisma.galleryItem.deleteMany({ where: { id, userId } });
    if (!count) throw ApiError.notFound('Photo');
  },
};
