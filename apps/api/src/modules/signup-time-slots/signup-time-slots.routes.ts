import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../lib/prisma.ts';
import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { ok, validated } from '../../utils/http.ts';
import { defaultTimeSlots, slotCode, timeRange } from './signup-time-slots.schema.ts';

const slotParams = z.object({ code: slotCode });
const rangeSelect = { startTime: true, endTime: true } as const;

export const signupTimeSlotsRoutes = Router()
  .get('/', async (_req, res) => {
    const stored = await prisma.signupTimeSlot.findMany();
    const slots = { ...defaultTimeSlots };
    for (const { code, startTime, endTime } of stored) {
      const slot = slotCode.safeParse(code);
      if (slot.success) slots[slot.data] = { startTime, endTime };
    }
    ok(res, slots);
  })
  .put(
    '/:code',
    authenticate,
    authorize('MENTOR', 'ADMIN'),
    validate({ params: slotParams, body: timeRange }),
    async (req, res) => {
      const { code } = validated<z.infer<typeof slotParams>>(req, 'params');
      const range = validated<z.infer<typeof timeRange>>(req, 'body');
      ok(
        res,
        await prisma.signupTimeSlot.upsert({
          where: { code },
          create: { code, ...range },
          update: range,
          select: rangeSelect,
        }),
      );
    },
  );
