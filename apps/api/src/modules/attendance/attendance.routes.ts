import type { Request, Response } from 'express';
import { Router } from 'express';

import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { idParam } from '../users/users.schema.ts';
import {
  byDateQuery,
  markAttendanceSchema,
  rangeQuery,
  type ByDateQuery,
  type MarkAttendanceInput,
  type RangeQuery,
} from './attendance.schema.ts';
import { attendanceService } from './attendance.service.ts';

const controller = {
  async mark(req: Request, res: Response) {
    const input = validated<MarkAttendanceInput>(req, 'body');
    created(res, await attendanceService.mark(currentUser(req).sub, input));
  },
  async forDate(req: Request, res: Response) {
    ok(res, await attendanceService.forDate(validated<ByDateQuery>(req, 'query')));
  },
  async mine(req: Request, res: Response) {
    ok(
      res,
      await attendanceService.forStudent(currentUser(req).sub, validated<RangeQuery>(req, 'query')),
    );
  },
  async forStudent(req: Request, res: Response) {
    const { id } = validated<{ id: string }>(req, 'params');
    ok(res, await attendanceService.forStudent(id, validated<RangeQuery>(req, 'query')));
  },
};

const staff = authorize('MENTOR', 'ADMIN');

export const attendanceRoutes = Router()
  .use(authenticate)
  .get('/me', authorize('STUDENT'), validate({ query: rangeQuery }), controller.mine)
  .get('/', staff, validate({ query: byDateQuery }), controller.forDate)
  .post('/', staff, validate({ body: markAttendanceSchema }), controller.mark)
  .get(
    '/students/:id',
    staff,
    validate({ params: idParam, query: rangeQuery }),
    controller.forStudent,
  );
