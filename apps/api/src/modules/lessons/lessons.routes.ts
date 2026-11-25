import type { Request, Response } from 'express';
import { Router } from 'express';

import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';
import {
  createLessonSchema,
  listLessonsQuery,
  updateLessonSchema,
  type CreateLessonInput,
  type ListLessonsQuery,
  type UpdateLessonInput,
} from './lessons.schema.ts';
import { lessonsService } from './lessons.service.ts';

const controller = {
  async list(req: Request, res: Response) {
    ok(res, await lessonsService.list(currentUser(req), validated<ListLessonsQuery>(req, 'query')));
  },
  async get(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    ok(res, await lessonsService.getById(currentUser(req), id));
  },
  async create(req: Request, res: Response) {
    const input = validated<CreateLessonInput>(req, 'body');
    created(res, await lessonsService.create(currentUser(req).sub, input));
  },
  async update(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    const input = validated<UpdateLessonInput>(req, 'body');
    ok(res, await lessonsService.update(currentUser(req).sub, id, input));
  },
  async remove(req: Request, res: Response) {
    await lessonsService.remove(currentUser(req).sub, validated<{ id: string }>(req, 'params').id);
    res.status(204).end();
  },
};

const staff = authorize('MENTOR', 'ADMIN');

export const lessonsRoutes = Router()
  .use(authenticate)
  .get('/', validate({ query: listLessonsQuery }), controller.list)
  .get('/:id', validate({ params: idParam }), controller.get)
  .post('/', staff, validate({ body: createLessonSchema }), controller.create)
  .patch('/:id', staff, validate({ params: idParam, body: updateLessonSchema }), controller.update)
  .delete('/:id', staff, validate({ params: idParam }), controller.remove);
