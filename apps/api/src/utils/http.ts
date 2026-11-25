import type { Request, Response } from 'express';

import type { TokenPayload } from '../lib/jwt.ts';
import { ApiError } from './ApiError.ts';

/** Standard success envelope: { data }. */
export function ok<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ data });
}

export function created<T>(res: Response, data: T) {
  return ok(res, data, 201);
}

/** Authenticated user set by the `authenticate` middleware. */
export function currentUser(req: Request): TokenPayload {
  if (!req.user) throw ApiError.unauthorized();
  return req.user;
}

/** Data validated by the `validate` middleware. */
export function validated<T>(req: Request, key: 'body' | 'query' | 'params'): T {
  return req.validated[key] as T;
}
