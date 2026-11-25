import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

import { ApiError } from '../utils/ApiError.ts';

type Schemas = Partial<Record<'body' | 'query' | 'params', z.ZodType>>;

/** Validate request parts with zod; parsed values go to req.validated. */
export function validate(schemas: Schemas) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.validated ??= {};
    for (const key of ['params', 'query', 'body'] as const) {
      const schema = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(req[key] ?? {});
      if (!result.success) {
        return next(ApiError.badRequest('Validation failed', z.flattenError(result.error)));
      }
      req.validated[key] = result.data;
    }
    next();
  };
}
