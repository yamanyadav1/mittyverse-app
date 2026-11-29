import type { Request, Response } from 'express';
import { Router } from 'express';

import { authenticate, authorize, parentView } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';
import {
  createFeeSchema,
  feesOverviewQuery,
  updateFeeSchema,
  type CreateFeeInput,
  type FeesOverviewQuery,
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
  async overview(req: Request, res: Response) {
    ok(res, await feesService.overview(validated<FeesOverviewQuery>(req, 'query')));
  },
  async remove(req: Request, res: Response) {
    await feesService.remove(validated<{ id: string }>(req, 'params').id);
    res.status(204).end();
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
  .get('/overview', staff, validate({ query: feesOverviewQuery }), controller.overview)
  .get('/students/:id', staff, validate({ params: idParam }), controller.forStudent)
  .post('/', staff, validate({ body: createFeeSchema }), controller.create)
  .patch('/:id', staff, validate({ params: idParam, body: updateFeeSchema }), controller.update)
  .delete('/:id', staff, validate({ params: idParam }), controller.remove);
