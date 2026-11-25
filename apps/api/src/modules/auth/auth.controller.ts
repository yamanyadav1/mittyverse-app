import type { Request, Response } from 'express';

import { created, ok, validated } from '../../utils/http.ts';
import type { LoginInput, RegisterInput } from './auth.schema.ts';
import { authService } from './auth.service.ts';

export const authController = {
  async register(req: Request, res: Response) {
    created(res, await authService.register(validated<RegisterInput>(req, 'body')));
  },
  async login(req: Request, res: Response) {
    ok(res, await authService.login(validated<LoginInput>(req, 'body')));
  },
};
