import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { env } from '../../config/env.ts';
import { ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';
import { adminService } from './admin.service.ts';

const usersQuery = z.object({
  role: z.enum(['STUDENT', 'MENTOR', 'PARENT']).optional(),
  search: z.string().trim().max(80).optional(),
});
const passwordSchema = z.object({
  password: z
    .string()
    .min(10)
    .max(128)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password is too long'),
});

const controller = {
  async overview(_req: Request, res: Response) {
    ok(res, await adminService.overview());
  },
  async users(req: Request, res: Response) {
    ok(res, await adminService.users(validated<z.infer<typeof usersQuery>>(req, 'query')));
  },
  async user(req: Request, res: Response) {
    ok(res, await adminService.user(validated<{ id: string }>(req, 'params').id));
  },
  async setPassword(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    const { password } = validated<{ password: string }>(req, 'body');
    ok(res, await adminService.setPassword(id, password));
  },
  async remove(req: Request, res: Response) {
    await adminService.remove(validated<{ id: string }>(req, 'params').id);
    res.status(204).end();
  },
};

/** Admin only. Everything else (sessions, fees, attendance, tasks) admins use as staff. */
export const adminRoutes = Router()
  .use(authenticate, authorize('ADMIN'))
  .get('/overview', controller.overview)
  // The code new mentors type when they sign up (set on the server as MENTOR_INVITE_CODE).
  .get('/invite-code', (_req: Request, res: Response) => ok(res, { code: env.MENTOR_INVITE_CODE }))
  .get('/users', validate({ query: usersQuery }), controller.users)
  .get('/users/:id', validate({ params: idParam }), controller.user)
  .patch(
    '/users/:id/password',
    validate({ params: idParam, body: passwordSchema }),
    controller.setPassword,
  )
  .delete('/users/:id', validate({ params: idParam }), controller.remove);
