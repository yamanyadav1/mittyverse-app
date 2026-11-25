import { z } from 'zod';

export const createFeeSchema = z.object({
  studentId: z.string().min(1),
  title: z.string().trim().min(2).max(100),
  /** Amount in paise (₹1 = 100). */
  amount: z.number().int().positive(),
  dueDate: z.coerce.date(),
});

export const updateFeeSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'OVERDUE', 'WAIVED']),
  reference: z.string().trim().max(100).optional(),
});

export type CreateFeeInput = z.infer<typeof createFeeSchema>;
export type UpdateFeeInput = z.infer<typeof updateFeeSchema>;
