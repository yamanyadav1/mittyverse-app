import type { Request, Response } from 'express';
import { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.ts';
import { storeUpload } from '../../lib/storage.ts';
import { mediaTypeOf, uploadMedia } from '../../middlewares/upload.ts';
import { validate } from '../../middlewares/validate.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';
import {
  createGallerySchema,
  listGalleryQuery,
  updateGallerySchema,
  type CreateGalleryInput,
  type ListGalleryQuery,
  type UpdateGalleryInput,
} from './gallery.schema.ts';
import { galleryService } from './gallery.service.ts';

const controller = {
  async list(req: Request, res: Response) {
    ok(res, await galleryService.list(currentUser(req), validated<ListGalleryQuery>(req, 'query')));
  },
  async create(req: Request, res: Response) {
    if (!req.file) throw ApiError.badRequest('Photo or video file is required (field "file")');
    const input = validated<CreateGalleryInput>(req, 'body');
    const media = { url: (await storeUpload(req.file)).url, mediaType: mediaTypeOf(req.file) };
    created(res, await galleryService.create(currentUser(req).sub, media, input));
  },
  async update(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    const input = validated<UpdateGalleryInput>(req, 'body');
    ok(res, await galleryService.update(currentUser(req).sub, id, input));
  },
  async remove(req: Request, res: Response) {
    await galleryService.remove(currentUser(req).sub, validated<{ id: string }>(req, 'params').id);
    res.status(204).end();
  },
};

export const galleryRoutes = Router()
  .use(authenticate)
  .get('/', validate({ query: listGalleryQuery }), controller.list)
  // multer must run first so multipart text fields are available in req.body
  .post('/', uploadMedia.single('file'), validate({ body: createGallerySchema }), controller.create)
  .patch('/:id', validate({ params: idParam, body: updateGallerySchema }), controller.update)
  .delete('/:id', validate({ params: idParam }), controller.remove);
