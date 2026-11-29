import { z } from 'zod';

const day = z.iso.date();
const status = z.enum(['PENDING', 'PAID', 'OVERDUE', 'WAIVED']);

const periodOk = (v: { periodStart?: string | null; periodEnd?: string | null }) =>
  !v.periodStart || !v.periodEnd || v.periodEnd >= v.periodStart;
const periodError = { message: 'The period must end after it starts', path: ['periodEnd'] };

export const createFeeSchema = z
  .object({
    studentId: z.string().min(1),
    title: z.string().trim().min(2).max(100),
    /** Amount in paise (₹1 = 100). */
    amount: z.number().int().positive(),
    dueDate: z.coerce.date(),
    /** The period this fee pays for. */
    periodStart: day.nullable().optional(),
    periodEnd: day.nullable().optional(),
    /** Record a fee that is already paid. */
    status: status.optional(),
    reference: z.string().trim().max(100).optional(),
  })
  .refine(periodOk, periodError);

export const updateFeeSchema = z
  .object({
    title: z.string().trim().min(2).max(100),
    amount: z.number().int().positive(),
    dueDate: z.coerce.date(),
    periodStart: day.nullable(),
    periodEnd: day.nullable(),
    status,
    reference: z.string().trim().max(100).nullable(),
  })
  .partial()
  .refine(periodOk, periodError);

export const feesOverviewQuery = z.object({
  batchId: z.string().optional(),
  search: z.string().trim().max(80).optional(),
});

export type CreateFeeInput = z.infer<typeof createFeeSchema>;
export type UpdateFeeInput = z.infer<typeof updateFeeSchema>;
export type FeesOverviewQuery = z.infer<typeof feesOverviewQuery>;
