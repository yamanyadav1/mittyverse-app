import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';

import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { createChildSchema, type CreateChildInput } from '../auth/auth.schema.ts';
import { idParam } from '../users/users.schema.ts';
import { parentsService } from './parents.service.ts';

const linkChildSchema = z.object({ code: z.string().trim().min(4).max(12) });

const controller = {
  async children(req: Request, res: Response) {
    ok(res, await parentsService.children(currentUser(req).sub));
  },
  async link(req: Request, res: Response) {
    const { code } = validated<{ code: string }>(req, 'body');
    created(res, await parentsService.link(currentUser(req).sub, code));
  },
  async createChild(req: Request, res: Response) {
    const input = validated<CreateChildInput>(req, 'body');
    created(res, await parentsService.createChild(currentUser(req).sub, input));
  },
  async unlink(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    await parentsService.unlink(currentUser(req).sub, id);
    res.status(204).end();
  },
  async myCode(req: Request, res: Response) {
    const studentId = currentUser(req).sub;
    const [code, parents] = await Promise.all([
      parentsService.codeFor(studentId),
      parentsService.parentsOf(studentId),
    ]);
    ok(res, { ...code, parents });
  },
};

/** The code stays with the student: a parent viewing as the child can't read it. */
function studentOnly(req: Request, _res: Response, next: NextFunction) {
  next(req.parentId ? ApiError.forbidden() : undefined);
}

const parent = authorize('PARENT');
const linkLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: true,
  message: {
    error: { code: 'RATE_LIMITED', message: 'Too many linking attempts. Please try later.' },
  },
});

export const parentsRoutes = Router()
  .use(authenticate)
  .get('/code', authorize('STUDENT'), studentOnly, controller.myCode)
  .get('/children', parent, controller.children)
  .post('/children', parent, linkLimiter, validate({ body: linkChildSchema }), controller.link)
  .post('/children/new', parent, validate({ body: createChildSchema }), controller.createChild)
  .delete('/children/:id', parent, validate({ params: idParam }), controller.unlink);
