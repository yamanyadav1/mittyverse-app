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
  const allowed: ('PUBLIC' | 'MENTORS')[] =
    isStaff(viewer.role) ? ['PUBLIC', 'MENTORS'] : ['PUBLIC'];
  return {
    OR: [{ visibility: { in: allowed } }, { userId: viewer.sub }],
  };
}

export const projectsService = {
  list(viewer: TokenPayload, userId?: string) {
    return prisma.project.findMany({
      where: { ...(userId ? { userId } : {}), ...projectVisibilityFilter(viewer, userId) },
      include: { user: { select: userSummarySelect }, images: { take: 6 } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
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

  async remove(userId: string, id: string) {
    const { count } = await prisma.project.deleteMany({ where: { id, userId } });
    if (!count) throw ApiError.notFound('Project');
  },
};
