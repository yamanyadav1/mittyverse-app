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
import {
  loginSchema,
  registerSchema,
  sendSignupCodeSchema,
  verifySignupCodeSchema,
  firebaseLinkQuerySchema,
  firebaseLinkCompleteSchema,
  type LoginInput,
} from './auth.schema.ts';
import { env } from '../../config/env.ts';
import { ApiError } from '../../utils/ApiError.ts';
import {
  sendFirebaseSignupLink,
  completeFirebaseSignupLink,
  firebaseLinkChallenge,
  firebaseEmailActionMode,
} from './firebase-email.ts';
import { firebaseEmailPage } from './firebase-email-page.ts';
import {
  sendSignupCode,
  verifySignupCode,
  signupEmailVerificationRequired,
  signupEmailDeliveryReady,
} from './email-otp.ts';

// Slow down brute-force attempts on auth endpoints.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
});
// Account failures are also counted across client IPs and login role tabs.
// Keep the existing IP limiter to bound attempts across many different accounts.
const loginAccountLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => validated<LoginInput>(req, 'body').email,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many login attempts. Try again later.',
    },
  },
});
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many code requests. Try again later.',
    },
  },
});

export const authRoutes = Router()
  .get('/email-verification', (_req, res) =>
    ok(res, {
      required: signupEmailVerificationRequired(),
      available: signupEmailDeliveryReady(),
      ...(env.EMAIL_PROVIDER === 'firebase' ? { method: 'firebase_link' } : {}),
      ...(env.EMAIL_PROVIDER === 'firebase' && env.FIREBASE_EMAIL_MODE === 'verification'
        ? { emailAction: 'verifyEmail' }
        : {}),
    }),
  )
  .post('/email-link', otpLimiter, validate({ body: sendSignupCodeSchema }), async (req, res) => {
    const { email } = validated<z.infer<typeof sendSignupCodeSchema>>(req, 'body');
    ok(res, await sendFirebaseSignupLink(email));
  })
  .get('/email-link/complete', validate({ query: firebaseLinkQuerySchema }), (req, res) => {
    const query = validated<z.infer<typeof firebaseLinkQuerySchema>>(req, 'query');
    // Firebase shares a custom action URL across email templates. Leave recovery
    // actions on its hosted handler; never forward to a caller-provided host.
    if (query.mode === 'resetPassword' || query.mode === 'recoverEmail') {
      if (!query.oobCode) throw ApiError.badRequest('Missing Firebase action code.');
      const hosted = new URL(`https://${env.FIREBASE_PROJECT_ID}.firebaseapp.com/__/auth/action`);
      hosted.searchParams.set('mode', query.mode);
      hosted.searchParams.set('oobCode', query.oobCode);
      if (env.FIREBASE_WEB_API_KEY) hosted.searchParams.set('apiKey', env.FIREBASE_WEB_API_KEY);
      res.redirect(303, hosted.href);
      return;
    }
    const parsed = firebaseLinkCompleteSchema.shape.challenge.safeParse(
      firebaseLinkChallenge(query),
    );
    if (!parsed.success)
      throw ApiError.badRequest('Invalid verification session. Request a new link in the app.');
    const challenge = parsed.data;
    const mode = query.mode ?? firebaseEmailActionMode();
    if (mode === 'signIn' && !query.oobCode)
      throw ApiError.badRequest('Missing Firebase sign-in code.');
    res
      .set('Referrer-Policy', 'no-referrer')
      .type('html')
      .send(firebaseEmailPage({ challenge, oobCode: query.oobCode, mode }));
  })
  .post(
    '/email-link/complete',
    authLimiter,
    validate({ body: firebaseLinkCompleteSchema }),
    async (req, res) => {
      const { email, challenge, oobCode, mode } = validated<
        z.infer<typeof firebaseLinkCompleteSchema>
      >(req, 'body');
      try {
        await completeFirebaseSignupLink(email, challenge, oobCode, mode);
        res
          .set('Referrer-Policy', 'no-referrer')
          .type('html')
          .send(
            firebaseEmailPage(
              undefined,
              'Email verified. Return to the Mittyverse app and tap “I’ve verified — create account”.',
            ),
          );
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        res
          .status(error.status)
          .set('Referrer-Policy', 'no-referrer')
          .type('html')
          .send(firebaseEmailPage(undefined, error.message));
      }
    },
  )
  .post('/email-otp', otpLimiter, validate({ body: sendSignupCodeSchema }), async (req, res) => {
    const { email } = validated<z.infer<typeof sendSignupCodeSchema>>(req, 'body');
    ok(res, await sendSignupCode(email));
  })
  .post(
    '/email-otp/verify',
    authLimiter,
    validate({ body: verifySignupCodeSchema }),
    async (req, res) => {
      const { email, code } = validated<z.infer<typeof verifySignupCodeSchema>>(req, 'body');
      ok(res, await verifySignupCode(email, code));
    },
  )
  .post('/register', authLimiter, validate({ body: registerSchema }), authController.register)
  .post(
    '/login',
    authLimiter,
    validate({ body: loginSchema }),
    loginAccountLimiter,
    authController.login,
  )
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
