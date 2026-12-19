import type { TokenPayload } from '../../lib/jwt.ts';
import { isStaff } from '../../lib/roles.ts';
import { prisma } from '../../lib/prisma.ts';
import { projectVisibilityFilter } from '../projects/projects.service.ts';
import { ApiError } from '../../utils/ApiError.ts';
import type { ListStudentsQuery, UpdateProfileInput } from './users.schema.ts';
import { profileSectionsSelect } from './profileSections.ts';
import { privateUserSelect, publicUserSelect, userSummarySelect } from './users.select.ts';
import { galleryVisibilityFilter } from '../gallery/gallery.service.ts';

export const usersService = {
  async getById(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { ...publicUserSelect, ...privateUserSelect },
    });
    if (!user) throw ApiError.notFound('User');
    return user;
  },

  /**
   * LinkedIn-style profile: user, projects (filtered by visibility for the viewer),
   * gallery, stats, recent classes attended and the mentors who taught them.
   */
  async getProfile(viewer: TokenPayload, id: string) {
    const projectWhere = projectVisibilityFilter(viewer, id);
    const canSeePrivate = viewer.sub === id || isStaff(viewer.role);
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        ...publicUserSelect,
        email: canSeePrivate,
        ...(canSeePrivate ? privateUserSelect : {}),
        projects: {
          where: projectWhere,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          // A few extra photos per project for the portfolio PDF.
          include: {
            images: {
              where: { mediaType: 'IMAGE' },
              orderBy: { createdAt: 'asc' },
              take: 4,
              select: { url: true },
            },
          },
        },
        gallery: {
          where: galleryVisibilityFilter(viewer),
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 12,
        },
        _count: {
          select: {
            projects: { where: projectWhere },
            gallery: { where: galleryVisibilityFilter(viewer) },
          },
        },
        ...profileSectionsSelect,
      },
    });
    if (!user) throw ApiError.notFound('User');

    // MongoDB sorts null dates last in descending order; current roles/schools
    // remain first in the profile, matching the existing mobile presentation.
    user.experiences.sort(
      (a, b) =>
        Number(b.endDate === null) - Number(a.endDate === null) ||
        (b.endDate?.getTime() ?? 0) - (a.endDate?.getTime() ?? 0) ||
        b.startDate.getTime() - a.startDate.getTime(),
    );
    user.educations.sort(
      (a, b) =>
        Number(b.endYear === null) - Number(a.endYear === null) ||
        (b.endYear ?? 0) - (a.endYear ?? 0),
    );

    // Classes = lessons on days the student was present or late.
    const attended = await prisma.attendance.findMany({
      where: { studentId: id, status: { in: ['PRESENT', 'LATE'] } },
      select: { date: true },
      orderBy: { date: 'desc' },
    });
    const recentDates = attended.slice(0, 30).map((a) => a.date);
    const recentClasses = recentDates.length
      ? await prisma.lesson.findMany({
          where: {
            date: { in: recentDates },
            OR: [{ batchId: null }, ...(user.batch ? [{ batchId: user.batch.id }] : [])],
          },
          select: {
            id: true,
            date: true,
            title: true,
            summary: true,
            mentor: { select: userSummarySelect },
          },
          orderBy: { date: 'desc' },
          take: 5,
        })
      : [];
    const mentors = [...new Map(recentClasses.map((c) => [c.mentor.id, c.mentor])).values()];

    return {
      ...user,
      stats: { memberSince: user.createdAt, classesAttended: attended.length },
      recentClasses,
      mentors,
    };
  },

  update(id: string, data: UpdateProfileInput) {
    return prisma.user.update({ where: { id }, data, select: publicUserSelect });
  },

  setImage(id: string, field: 'avatarUrl' | 'coverUrl', url: string) {
    return prisma.user.update({ where: { id }, data: { [field]: url }, select: publicUserSelect });
  },

  async setBatch(studentId: string, batchId: string | null) {
    const student = await prisma.user.findFirst({ where: { id: studentId, role: 'STUDENT' } });
    if (!student) throw ApiError.notFound('Student');
    return prisma.user.update({
      where: { id: studentId },
      data: { batchId },
      select: publicUserSelect,
    });
  },

  listStudents({ search, batchId }: ListStudentsQuery) {
    return prisma.user.findMany({
      where: {
        role: 'STUDENT',
        ...(batchId ? { batchId } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: { id: true, name: true, email: true, avatarUrl: true, batch: true },
      orderBy: { name: 'asc' },
    });
  },
};
