import { Router } from 'express';
import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import type { z } from 'zod';

import { validate } from '../../middlewares/validate.ts';
import { authenticate } from '../../middlewares/authenticate.ts';
import { prisma } from '../../lib/prisma.ts';
import { ok, validated } from '../../utils/http.ts';
import { authController } from './auth.controller.ts';
import { loginSchema, registerSchema, sendSignupCodeSchema } from './auth.schema.ts';
import {
  sendSignupCode,
  signupEmailVerificationRequired,
  signupEmailDeliveryReady,
} from './email-otp.ts';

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
    ok(res, { required: signupEmailVerificationRequired(), available: signupEmailDeliveryReady() }),
  )
  .post('/email-otp', otpLimiter, validate({ body: sendSignupCodeSchema }), async (req, res) => {
    const { email } = validated<z.infer<typeof sendSignupCodeSchema>>(req, 'body');
    ok(res, await sendSignupCode(email));
  })
  .post('/register', authLimiter, validate({ body: registerSchema }), authController.register)
  .post('/login', authLimiter, validate({ body: loginSchema }), authController.login)
  .post('/logout', authenticate, async (req, res) => {
    const token = req.headers.authorization!.slice(7);
    const payload = jwt.decode(token) as jwt.JwtPayload;
    await prisma.revokedSession.upsert({
      where: { tokenHash: createHash('sha256').update(token).digest('hex') },
      create: {
        tokenHash: createHash('sha256').update(token).digest('hex'),
        expiresAt: new Date(payload.exp! * 1000),
      },
      update: {},
    });
    res.sendStatus(204);
  });
