import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';

import { isProd } from '../config/env.ts';
import { Prisma } from '../generated/prisma/client.ts';
import { logger } from '../lib/logger.ts';
import { ApiError } from '../utils/ApiError.ts';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(ApiError.notFound(`Route ${req.method} ${req.path}`));
}

// Express recognises error handlers by their 4 arguments.
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  let error: ApiError;

  if (err instanceof ApiError) error = err;
  else if (err instanceof multer.MulterError) error = ApiError.badRequest(err.message);
  else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')
    error = ApiError.conflict('Record already exists');
  else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025')
    error = ApiError.notFound();
  else if (err instanceof SyntaxError && 'body' in err)
    error = ApiError.badRequest('Malformed JSON body');
  else if (err instanceof Error && 'type' in err && err.type === 'entity.too.large')
    error = new ApiError(413, 'Request body is too large', 'PAYLOAD_TOO_LARGE');
  else {
    logger.error({ err, path: req.path }, 'Unhandled error');
    error = new ApiError(500, 'Something went wrong', 'INTERNAL_ERROR');
  }

  res.status(error.status).json({
    error: {
      code: error.code,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
      ...(!isProd && error.status === 500 && err instanceof Error ? { stack: err.stack } : {}),
    },
  });
}
