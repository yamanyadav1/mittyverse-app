import type { Request, Response } from 'express';
import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.ts';
import { storeUpload } from '../../lib/storage.ts';
import { uploadImage } from '../../middlewares/upload.ts';
import { validate } from '../../middlewares/validate.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';
import {
  createProjectSchema,
  listProjectsQuery,
  updateProjectSchema,
  type CreateProjectInput,
  type UpdateProjectInput,
} from './projects.schema.ts';
import { projectsService } from './projects.service.ts';

const controller = {
  async list(req: Request, res: Response) {
    const { userId } = validated<{ userId?: string }>(req, 'query');
    ok(res, await projectsService.list(currentUser(req), userId));
  },
  async get(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    ok(res, await projectsService.getById(currentUser(req), id));
  },
  async create(req: Request, res: Response) {
    const input = validated<CreateProjectInput>(req, 'body');
    created(res, await projectsService.create(currentUser(req).sub, input));
  },
  async update(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    const input = validated<UpdateProjectInput>(req, 'body');
    ok(res, await projectsService.update(currentUser(req).sub, id, input));
  },
  async uploadCover(req: Request, res: Response) {
    if (!req.file) throw ApiError.badRequest('Image file is required (field "file")');
    const { id } = validated<{ id: string }>(req, 'params');
    ok(
      res,
      await projectsService.setCover(currentUser(req).sub, id, (await storeUpload(req.file)).url),
    );
  },
  async remove(req: Request, res: Response) {
    await projectsService.remove(currentUser(req).sub, validated<{ id: string }>(req, 'params').id);
    res.status(204).end();
  },
};

export const projectsRoutes = Router()
  .use(authenticate)
  .get('/', validate({ query: listProjectsQuery }), controller.list)
  .get('/:id', validate({ params: idParam }), controller.get)
  .post('/', validate({ body: createProjectSchema }), controller.create)
  .patch('/:id', validate({ params: idParam, body: updateProjectSchema }), controller.update)
  .post(
    '/:id/cover',
    uploadImage.single('file'),
    validate({ params: idParam }),
    controller.uploadCover,
  )
  .delete('/:id', validate({ params: idParam }), controller.remove);
