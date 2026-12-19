import jwt, { type SignOptions } from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';

import { env } from '../config/env.ts';
import type { Role } from '../generated/prisma/enums.ts';

export interface TokenPayload {
  sub: string;
  role: Role;
  version?: number;
}

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign({ ...payload, version: payload.version ?? 0 }, env.JWT_SECRET, {
    algorithm: 'HS256',
    jwtid: randomUUID(),
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): TokenPayload {
  const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  if (
    typeof payload === 'string' ||
    payload.aud !== undefined ||
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    !['STUDENT', 'PARENT', 'MENTOR', 'ADMIN'].includes(payload.role) ||
    typeof payload.exp !== 'number' ||
    (payload.version !== undefined && (!Number.isInteger(payload.version) || payload.version < 0))
  )
    throw new Error('Invalid session');
  return payload as TokenPayload;
}
