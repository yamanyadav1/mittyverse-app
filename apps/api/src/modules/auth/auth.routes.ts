import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { validate } from '../../middlewares/validate.ts';
import { authController } from './auth.controller.ts';
import { loginSchema, registerSchema } from './auth.schema.ts';

// Slow down brute-force attempts on auth endpoints.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true });

export const authRoutes = Router()
  .post('/register', authLimiter, validate({ body: registerSchema }), authController.register)
  .post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
