import type { NextFunction, Request, Response } from 'express';
import { createHash } from 'node:crypto';

import type { Role } from '../generated/prisma/enums.ts';
import { verifyAccessToken, type TokenPayload } from '../lib/jwt.ts';
import { prisma } from '../lib/prisma.ts';
import { ApiError } from '../utils/ApiError.ts';

export const CHILD_HEADER = 'x-child-id';

/**
 * Verifies the access token. A parent can send `X-Child-Id` on GET requests to read a
 * linked child's data: the request then runs as that student (read-only), with
 * `req.parentId` set, so every student endpoint works for parents unchanged.
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(ApiError.unauthorized());
  let payload: TokenPayload;
  try {
    payload = verifyAccessToken(header.slice(7));
  } catch {
    return next(ApiError.unauthorized('Session expired, please log in again'));
  }
  const [account, revoked] = await Promise.all([
    prisma.user.findUnique({
      where: { id: payload.sub },
      select: { role: true, sessionVersion: true },
    }),
    prisma.revokedSession.findUnique({
      where: { tokenHash: createHash('sha256').update(header.slice(7)).digest('hex') },
      select: { tokenHash: true },
    }),
  ]);
  if (
    !account ||
    account.role !== payload.role ||
    account.sessionVersion !== (payload.version ?? 0) ||
    revoked
  )
    return next(ApiError.unauthorized('Session expired, please log in again'));
  req.user = payload;

  const childId = req.headers[CHILD_HEADER];
  if (payload.role !== 'PARENT' || typeof childId !== 'string' || !childId) return next();
  if (req.method !== 'GET')
    return next(ApiError.forbidden("Parents can only view their child's data"));
  try {
    const link = await prisma.parentLink.findUnique({
      where: { parentId_childId: { parentId: payload.sub, childId } },
      select: { childId: true },
    });
    if (!link) return next(ApiError.forbidden('This child is not linked to your account'));
    req.parentId = payload.sub;
    req.user = { sub: childId, role: 'STUDENT' };
    next();
  } catch (err) {
    next(err);
  }
}

/** Only a parent viewing their child (e.g. fees are shown to parents, not students). */
export function parentView(req: Request, _res: Response, next: NextFunction) {
  if (!req.parentId) return next(ApiError.forbidden('Fees are shown in the parent app'));
  next();
}

/** Allow only the given roles. Use after `authenticate`. */
export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };
}
