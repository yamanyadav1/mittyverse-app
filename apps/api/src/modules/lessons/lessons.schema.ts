import { z } from 'zod';

import { paginationQuery } from '../../utils/pagination.ts';

export const createLessonSchema = z.object({
  date: z.iso.date(),
  title: z.string().trim().min(2).max(150),
  summary: z.string().trim().min(2).max(300),
  content: z.string().trim().max(10_000).optional(),
  topics: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  /** Checklist items students tick off ("Watch the recording", "Finish the wiring"). */
  tasks: z.array(z.string().trim().min(2).max(120)).max(12).default([]),
  batchId: z.string().optional(),
});

export const updateLessonSchema = createLessonSchema.partial();

export const taskParam = z.object({ taskId: z.string().min(1) });
export const setTaskDoneSchema = z.object({ done: z.boolean() });

export const listLessonsQuery = paginationQuery.extend({ batchId: z.string().optional() });

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
export type ListLessonsQuery = z.infer<typeof listLessonsQuery>;
export type SetTaskDoneInput = z.infer<typeof setTaskDoneSchema>;
