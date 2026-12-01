import { z } from 'zod';

import { paginationQuery } from '../../utils/pagination.ts';

const lessonFields = z.object({
  date: z.iso.date(),
  title: z.string().trim().min(2).max(150),
  /** One-liner for cards. Optional: the first line of `content` (or the title) is used. */
  summary: z.string().trim().min(2).max(300).optional(),
  content: z.string().trim().max(10_000).optional(),
  topics: z.array(z.string().trim().min(1).max(40)).max(15),
  /** Class type: an app catalogue id ("robotics") or the mentor's own words. */
  subject: z.string().trim().min(1).max(60).optional(),
  /** Every class type picked: catalogue ids and/or the mentor's own words. */
  subjects: z.array(z.string().trim().min(1).max(60)).max(8).optional(),
  /** Checklist items students tick off ("Watch the recording", "Finish the wiring"). */
  tasks: z.array(z.string().trim().min(2).max(120)).max(12),
  batchId: z.string().optional(),
  /** When the class runs (ISO date-time with offset). Drives "Live Now" on the app. */
  startsAt: z.iso.datetime({ offset: true }).optional(),
  endsAt: z.iso.datetime({ offset: true }).optional(),
});

const endsAfterStart = (v: { startsAt?: string; endsAt?: string }) =>
  !v.startsAt || !v.endsAt || new Date(v.endsAt) > new Date(v.startsAt);
const timeError = { message: 'End time must be after start time', path: ['endsAt'] };

export const createLessonSchema = lessonFields
  .extend({
    topics: lessonFields.shape.topics.default([]),
    tasks: lessonFields.shape.tasks.default([]),
  })
  .refine(endsAfterStart, timeError);
/** No defaults here: a field left out is left unchanged (tasks and topics too). */
export const updateLessonSchema = lessonFields.partial().refine(endsAfterStart, timeError);

export const taskParam = z.object({ taskId: z.string().min(1) });
export const setTaskDoneSchema = z.object({ done: z.boolean() });

export const listLessonsQuery = paginationQuery.extend({ batchId: z.string().optional() });

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
export type ListLessonsQuery = z.infer<typeof listLessonsQuery>;
export type SetTaskDoneInput = z.infer<typeof setTaskDoneSchema>;
