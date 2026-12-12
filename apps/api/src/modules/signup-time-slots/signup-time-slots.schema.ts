import { z } from 'zod';

export const slotCode = z.enum(['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT']);
type SlotCode = z.infer<typeof slotCode>;

const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid time');

export const timeRange = z
  .object({ startTime: clockTime, endTime: clockTime })
  .refine(({ startTime, endTime }) => endTime > startTime, {
    message: 'End time must be after the start time',
    path: ['endTime'],
  });

export const defaultTimeSlots: Record<SlotCode, z.infer<typeof timeRange>> = {
  MORNING: { startTime: '08:00', endTime: '11:00' },
  AFTERNOON: { startTime: '12:00', endTime: '15:00' },
  EVENING: { startTime: '15:00', endTime: '18:00' },
  NIGHT: { startTime: '18:00', endTime: '21:00' },
};
