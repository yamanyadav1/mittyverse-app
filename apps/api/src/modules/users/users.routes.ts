import { Router } from 'express';

import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { uploadImage } from '../../middlewares/upload.ts';
import { validate } from '../../middlewares/validate.ts';
import { profileSectionRoutes } from './profileSections.ts';
import { usersController } from './users.controller.ts';
import { idParam, listStudentsQuery, setBatchSchema, updateProfileSchema } from './users.schema.ts';

export const usersRoutes = Router()
  .use(authenticate)
  .get('/me', usersController.me)
  .patch('/me', validate({ body: updateProfileSchema }), usersController.updateMe)
  .post('/me/avatar', uploadImage.single('file'), usersController.uploadAvatar)
  .post('/me/cover', uploadImage.single('file'), usersController.uploadCover)
  .use(profileSectionRoutes)
  .get(
    '/students',
    authorize('MENTOR', 'ADMIN'),
    validate({ query: listStudentsQuery }),
    usersController.students,
  )
  .patch(
    '/:id/batch',
    authorize('MENTOR', 'ADMIN'),
    validate({ params: idParam, body: setBatchSchema }),
    usersController.setBatch,
  )
  .get('/:id/profile', validate({ params: idParam }), usersController.profile);
