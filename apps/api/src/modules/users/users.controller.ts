import type { Request, Response } from 'express';

import { storeUpload } from '../../lib/storage.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { currentUser, ok, validated } from '../../utils/http.ts';
import type { ListStudentsQuery, SetBatchInput, UpdateProfileInput } from './users.schema.ts';
import { usersService } from './users.service.ts';

export const usersController = {
  async me(req: Request, res: Response) {
    ok(res, await usersService.getById(currentUser(req).sub));
  },
  async updateMe(req: Request, res: Response) {
    ok(
      res,
      await usersService.update(currentUser(req).sub, validated<UpdateProfileInput>(req, 'body')),
    );
  },
  async uploadAvatar(req: Request, res: Response) {
    if (!req.file) throw ApiError.badRequest('Image file is required (field "file")');
    ok(
      res,
      await usersService.setImage(
        currentUser(req).sub,
        'avatarUrl',
        (await storeUpload(req.file)).url,
      ),
    );
  },
  async uploadCover(req: Request, res: Response) {
    if (!req.file) throw ApiError.badRequest('Image file is required (field "file")');
    ok(
      res,
      await usersService.setImage(
        currentUser(req).sub,
        'coverUrl',
        (await storeUpload(req.file)).url,
      ),
    );
  },
  async profile(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    ok(res, await usersService.getProfile(currentUser(req), id));
  },
  async setBatch(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    const { batchId } = validated<SetBatchInput>(req, 'body');
    ok(res, await usersService.setBatch(id, batchId));
  },
  async students(req: Request, res: Response) {
    ok(res, await usersService.listStudents(validated<ListStudentsQuery>(req, 'query')));
  },
};
