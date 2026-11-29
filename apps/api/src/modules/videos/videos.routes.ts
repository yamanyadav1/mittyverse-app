import type { Request, Response } from 'express';
import { Router } from 'express';

import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { storeUpload } from '../../lib/storage.ts';
import { uploadVideo } from '../../middlewares/upload.ts';
import { validate } from '../../middlewares/validate.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';
import {
  createVideoSchema,
  listVideosQuery,
  updateVideoSchema,
  type CreateVideoInput,
  type ListVideosQuery,
  type UpdateVideoInput,
} from './videos.schema.ts';
import { videosService } from './videos.service.ts';

const controller = {
  async list(req: Request, res: Response) {
    ok(res, await videosService.list(currentUser(req), validated<ListVideosQuery>(req, 'query')));
  },
  async create(req: Request, res: Response) {
    const input = validated<CreateVideoInput>(req, 'body');
    const stored = req.file ? await storeUpload(req.file) : input.url ? { url: input.url } : null;
    if (!stored) throw ApiError.badRequest('Upload a video file or provide a video URL');
    created(res, await videosService.create(currentUser(req).sub, stored, input));
  },
  async update(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    ok(res, await videosService.update(id, validated<UpdateVideoInput>(req, 'body')));
  },
  async remove(req: Request, res: Response) {
    await videosService.remove(validated<{ id: string }>(req, 'params').id);
    res.status(204).end();
  },
};

const staff = authorize('MENTOR', 'ADMIN');

export const videosRoutes = Router()
  .use(authenticate)
  .get('/', validate({ query: listVideosQuery }), controller.list)
  .post(
    '/',
    staff,
    uploadVideo.single('file'),
    validate({ body: createVideoSchema }),
    controller.create,
  )
  .patch('/:id', staff, validate({ params: idParam, body: updateVideoSchema }), controller.update)
  .delete('/:id', staff, validate({ params: idParam }), controller.remove);
