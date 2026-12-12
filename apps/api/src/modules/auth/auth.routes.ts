import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import type { z } from 'zod';

import { validate } from '../../middlewares/validate.ts';
import { ok, validated } from '../../utils/http.ts';
import { authController } from './auth.controller.ts';
import { loginSchema, registerSchema, sendSignupCodeSchema } from './auth.schema.ts';
import { sendSignupCode, signupEmailVerificationRequired } from './email-otp.ts';

// Slow down brute-force attempts on auth endpoints.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true });
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many code requests. Try again later.' } },
});

export const authRoutes = Router()
  .get('/email-verification', (_req, res) =>
    ok(res, { required: signupEmailVerificationRequired() }),
  )
  .post('/email-otp', otpLimiter, validate({ body: sendSignupCodeSchema }), async (req, res) => {
    const { email } = validated<z.infer<typeof sendSignupCodeSchema>>(req, 'body');
    ok(res, await sendSignupCode(email));
  })
  .post('/register', authLimiter, validate({ body: registerSchema }), authController.register)
  .post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
