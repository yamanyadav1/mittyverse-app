import { z } from 'zod';

const status = z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']);
/** Calendar date, YYYY-MM-DD. */
const isoDate = z.iso.date();

export const markAttendanceSchema = z.object({
  date: isoDate,
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status,
        note: z.string().trim().max(200).optional(),
      }),
    )
    .min(1)
    .max(500),
});

export const rangeQuery = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
});

export const byDateQuery = z.object({ date: isoDate, batchId: z.string().optional() });

export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;
export type RangeQuery = z.infer<typeof rangeQuery>;
export type ByDateQuery = z.infer<typeof byDateQuery>;
