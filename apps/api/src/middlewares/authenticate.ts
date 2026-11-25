import type { NextFunction, Request, Response } from 'express';

import type { Role } from '../generated/prisma/enums.ts';
import { verifyAccessToken } from '../lib/jwt.ts';
import { ApiError } from '../utils/ApiError.ts';

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(ApiError.unauthorized());
  try {
    req.user = verifyAccessToken(header.slice(7));
    next();
  } catch {
    next(ApiError.unauthorized('Session expired, please log in again'));
  }
}

/** Allow only the given roles. Use after `authenticate`. */
export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };
}
