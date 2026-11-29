import type { Prisma } from '../../generated/prisma/client.ts';
import type { TokenPayload } from '../../lib/jwt.ts';
import { prisma } from '../../lib/prisma.ts';
import { isStaff } from '../../lib/roles.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { userSummarySelect } from '../users/users.select.ts';
import type { CreateProjectInput, UpdateProjectInput } from './projects.schema.ts';

/**
 * Visibility rules: owners see everything, mentors/admins see PUBLIC + MENTORS,
 * everyone else only PUBLIC.
 */
export function projectVisibilityFilter(
  viewer: TokenPayload,
  ownerId?: string,
): Prisma.ProjectWhereInput {
  if (ownerId && viewer.sub === ownerId) return {};
  const allowed: ('PUBLIC' | 'MENTORS')[] = isStaff(viewer.role)
    ? ['PUBLIC', 'MENTORS']
    : ['PUBLIC'];
  return {
    OR: [{ visibility: { in: allowed } }, { userId: viewer.sub }],
  };
}

export const projectsService = {
  list(viewer: TokenPayload, userId?: string) {
    return prisma.project.findMany({
      where: { ...(userId ? { userId } : {}), ...projectVisibilityFilter(viewer, userId) },
      include: { user: { select: userSummarySelect }, images: { take: 6 } },
      // Newest upload first; id breaks ties so editing never reorders the list.
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
  },

  /** One project with all its photos, if the viewer may see it. */
  async getById(viewer: TokenPayload, id: string) {
    const project = await prisma.project.findFirst({
      where: { id, ...projectVisibilityFilter(viewer) },
      include: {
        user: { select: userSummarySelect },
        images: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!project) throw ApiError.notFound('Project');
    return project;
  },

  create(userId: string, data: CreateProjectInput) {
    return prisma.project.create({ data: { ...data, userId } });
  },

  async update(userId: string, id: string, data: UpdateProjectInput) {
    const { count } = await prisma.project.updateMany({ where: { id, userId }, data });
    if (!count) throw ApiError.notFound('Project');
    return prisma.project.findUniqueOrThrow({ where: { id } });
  },

  async setCover(userId: string, id: string, coverUrl: string) {
    return projectsService.update(userId, id, { coverUrl });
  },

  /** Deletes the project and the photos uploaded to it. */
  async remove(userId: string, id: string) {
    await prisma.$transaction(async (tx) => {
      const project = await tx.project.findFirst({ where: { id, userId }, select: { id: true } });
      if (!project) throw ApiError.notFound('Project');
      // Photos first: deleting the project would only unlink them (projectId -> null).
      await tx.galleryItem.deleteMany({ where: { projectId: id, userId } });
      await tx.project.delete({ where: { id } });
    });
  },
};
