import type { TokenPayload } from '../lib/jwt.ts';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
      /** Set when a parent is viewing a linked child's data (req.user is then the child). */
      parentId?: string;
      validated: { body?: unknown; query?: unknown; params?: unknown };
    }
  }
}

export {};
