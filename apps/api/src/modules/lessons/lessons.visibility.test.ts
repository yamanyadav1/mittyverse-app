import { describe, expect, it, vi } from 'vitest';

import { prisma } from '../../lib/prisma.ts';
import { tasksService } from '../tasks/tasks.service.ts';
import { videosService } from '../videos/videos.service.ts';
import { lessonsService } from './lessons.service.ts';

vi.mock('../../lib/prisma.ts', () => ({
  prisma: {
    user: { findUniqueOrThrow: vi.fn() },
    lesson: { findMany: vi.fn() },
    lessonTask: { findMany: vi.fn() },
    video: { findMany: vi.fn() },
  },
}));

describe('New student feed', () => {
  it('filters sessions, homework and mentor videos at the signup time', async () => {
    const registeredAt = new Date('2026-12-11T19:00:00Z');
    const student = { sub: 'student-id', role: 'STUDENT' } as const;
    vi.mocked(prisma.user.findUniqueOrThrow).mockResolvedValue({
      batchId: 'batch-id',
      createdAt: registeredAt,
    } as Awaited<ReturnType<typeof prisma.user.findUniqueOrThrow>>);
    vi.mocked(prisma.lesson.findMany).mockResolvedValue([]);
    vi.mocked(prisma.lessonTask.findMany).mockResolvedValue([]);
    vi.mocked(prisma.video.findMany).mockResolvedValue([]);

    await lessonsService.list(student, { limit: 10 });
    await tasksService.list(student);
    await videosService.list(student, { limit: 10 });

    const content = {
      createdAt: { gte: registeredAt },
      OR: [{ batchId: null }, { batchId: 'batch-id' }],
    };
    const lesson = { ...content, date: { gte: new Date('2026-12-12T00:00:00Z') } };
    expect(prisma.lesson.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: lesson }));
    expect(prisma.lessonTask.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { lesson } }),
    );
    expect(prisma.video.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { ...content, AND: [{ OR: [{ lessonId: null }, { lesson }] }] },
      }),
    );
  });
});
