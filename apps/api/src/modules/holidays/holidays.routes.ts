import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../lib/prisma.ts';
import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { created, ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';

const toDate = (d: string) => new Date(`${d}T00:00:00.000Z`);

const rangeQuery = z.object({ from: z.iso.date().optional(), to: z.iso.date().optional() });
const createHolidaySchema = z.object({
  date: z.iso.date(),
  name: z.string().trim().min(2).max(80),
});

// Small module: routes + handlers kept together until it grows.
export const holidaysRoutes = Router()
  .use(authenticate)
  .get('/', validate({ query: rangeQuery }), async (req: Request, res: Response) => {
    const { from, to } = validated<z.infer<typeof rangeQuery>>(req, 'query');
    ok(
      res,
      await prisma.holiday.findMany({
        where: {
          date: { ...(from ? { gte: toDate(from) } : {}), ...(to ? { lte: toDate(to) } : {}) },
        },
        orderBy: { date: 'asc' },
      }),
    );
  })
  .post(
    '/',
    authorize('MENTOR', 'ADMIN'),
    validate({ body: createHolidaySchema }),
    async (req: Request, res: Response) => {
      const { date, name } = validated<z.infer<typeof createHolidaySchema>>(req, 'body');
      // Upsert so tapping "holiday" twice on the same day just renames it.
      created(
        res,
        await prisma.holiday.upsert({
          where: { date: toDate(date) },
          create: { date: toDate(date), name },
          update: { name },
        }),
      );
    },
  )
  .delete(
    '/:id',
    authorize('MENTOR', 'ADMIN'),
    validate({ params: idParam }),
    async (req: Request, res: Response) => {
      await prisma.holiday.delete({ where: { id: validated<{ id: string }>(req, 'params').id } });
      res.status(204).end();
    },
  );
