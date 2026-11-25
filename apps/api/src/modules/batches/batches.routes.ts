import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../lib/prisma.ts';
import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { created, ok, validated } from '../../utils/http.ts';

const createBatchSchema = z.object({
  name: z.string().trim().min(2).max(60),
  startDate: z.coerce.date().optional(),
});

// Small module: routes + handlers kept together until it grows.
export const batchesRoutes = Router()
  .use(authenticate)
  .get('/', async (_req: Request, res: Response) => {
    ok(
      res,
      await prisma.batch.findMany({
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { students: true } } },
      }),
    );
  })
  .post(
    '/',
    authorize('MENTOR', 'ADMIN'),
    validate({ body: createBatchSchema }),
    async (req: Request, res: Response) => {
      const data = validated<z.infer<typeof createBatchSchema>>(req, 'body');
      created(res, await prisma.batch.create({ data }));
    },
  );
