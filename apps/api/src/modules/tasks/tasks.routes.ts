import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';

import { storeUpload } from '../../lib/storage.ts';
import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { mediaTypeOf, uploadMedia } from '../../middlewares/upload.ts';
import { validate } from '../../middlewares/validate.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';
import {
  createTaskSchema,
  fileParam,
  reviewSchema,
  submitSchema,
  updateTaskSchema,
  type CreateTaskInput,
  type ReviewInput,
  type SubmitInput,
  type UpdateTaskInput,
} from './tasks.schema.ts';
import { tasksService } from './tasks.service.ts';

const controller = {
  async list(req: Request, res: Response) {
    ok(res, await tasksService.list(currentUser(req)));
  },
  async get(req: Request, res: Response) {
    ok(res, await tasksService.get(currentUser(req), validated<{ id: string }>(req, 'params').id));
  },
  async create(req: Request, res: Response) {
    created(res, await tasksService.create(validated<CreateTaskInput>(req, 'body')));
  },
  async update(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    ok(res, await tasksService.update(id, validated<UpdateTaskInput>(req, 'body')));
  },
  async remove(req: Request, res: Response) {
    await tasksService.remove(validated<{ id: string }>(req, 'params').id);
    res.status(204).end();
  },
  async submit(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    const { note } = validated<SubmitInput>(req, 'body');
    const file = req.file
      ? { url: (await storeUpload(req.file)).url, mediaType: mediaTypeOf(req.file) }
      : undefined;
    if (!file && note === undefined) throw ApiError.badRequest('Add a photo, a video or a note');
    created(res, await tasksService.submit(currentUser(req), id, note, file));
  },
  async withdraw(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    await tasksService.withdraw(currentUser(req).sub, id);
    res.status(204).end();
  },
  async removeFile(req: Request, res: Response) {
    const { fileId } = validated<{ fileId: string }>(req, 'params');
    await tasksService.removeFile(currentUser(req).sub, fileId);
    res.status(204).end();
  },
  async review(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    ok(res, await tasksService.review(id, validated<ReviewInput>(req, 'body')));
  },
};

/** Only the student themself hands in work (a parent viewing as the child cannot). */
function studentOnly(req: Request, _res: Response, next: NextFunction) {
  next(req.parentId ? ApiError.forbidden() : undefined);
}

const staff = authorize('MENTOR', 'ADMIN');
const student = [authorize('STUDENT'), studentOnly];

export const tasksRoutes = Router()
  .use(authenticate)
  .get('/', controller.list)
  .post('/', staff, validate({ body: createTaskSchema }), controller.create)
  .delete('/files/:fileId', ...student, validate({ params: fileParam }), controller.removeFile)
  .patch(
    '/submissions/:id/review',
    staff,
    validate({ params: idParam, body: reviewSchema }),
    controller.review,
  )
  .get('/:id', validate({ params: idParam }), controller.get)
  .patch('/:id', staff, validate({ params: idParam, body: updateTaskSchema }), controller.update)
  .delete('/:id', staff, validate({ params: idParam }), controller.remove)
  // multer first so multipart text fields (note) are in req.body
  .post(
    '/:id/submission',
    ...student,
    uploadMedia.single('file'),
    validate({ params: idParam, body: submitSchema }),
    controller.submit,
  )
  .delete('/:id/submission', ...student, validate({ params: idParam }), controller.withdraw);
