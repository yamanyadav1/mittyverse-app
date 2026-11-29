import type { Request, Response } from 'express';
import { Router } from 'express';

import { authenticate, authorize, parentView } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';
import {
  createFeeSchema,
  updateFeeSchema,
  type CreateFeeInput,
  type UpdateFeeInput,
} from './fees.schema.ts';
import { feesService } from './fees.service.ts';

const controller = {
  async mine(req: Request, res: Response) {
    ok(res, await feesService.forStudent(currentUser(req).sub));
  },
  async forStudent(req: Request, res: Response) {
    ok(res, await feesService.forStudent(validated<{ id: string }>(req, 'params').id));
  },
  async create(req: Request, res: Response) {
    created(res, await feesService.create(validated<CreateFeeInput>(req, 'body')));
  },
  async update(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    ok(res, await feesService.update(id, validated<UpdateFeeInput>(req, 'body')));
  },
};

const staff = authorize('MENTOR', 'ADMIN');

export const feesRoutes = Router()
  .use(authenticate)
  .get('/me', authorize('STUDENT'), parentView, controller.mine)
  .get('/students/:id', staff, validate({ params: idParam }), controller.forStudent)
  .post('/', staff, validate({ body: createFeeSchema }), controller.create)
  .patch('/:id', staff, validate({ params: idParam, body: updateFeeSchema }), controller.update);
