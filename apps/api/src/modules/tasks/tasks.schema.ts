import { z } from 'zod';

const dueDate = z.iso.date().nullable().optional();

export const createTaskSchema = z.object({
  lessonId: z.string().min(1),
  title: z.string().trim().min(2).max(120),
  details: z.string().trim().max(2000).optional(),
  /** Last day to hand it in (YYYY-MM-DD). */
  dueDate,
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  details: z.string().trim().max(2000).nullable().optional(),
  dueDate,
});

/** Multipart text fields that come with a proof upload. */
export const submitSchema = z.object({
  note: z.string().trim().max(1000).optional(),
});

export const reviewSchema = z.object({
  reviewed: z.boolean(),
  feedback: z.string().trim().max(1000).nullable().optional(),
});

export const fileParam = z.object({ fileId: z.string().min(1) });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type SubmitInput = z.infer<typeof submitSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
