import pino from 'pino';

import { env, isProd } from '../config/env.ts';

export const loggerRedactPaths = [
  'req.headers.authorization',
  'req.url',
  'req.originalUrl',
  'req.query',
  'req.headers.cookie',
  'req.headers.referer',
  'req.body',
  'res.headers["set-cookie"]',
  'res.headers.location',
  'password',
  'passwordHash',
  'emailOtp',
  'firebaseEmailToken',
  'emailVerificationToken',
  'verificationToken',
  'oobCode',
  'FIREBASE_WEB_API_KEY',
  'private_key',
  'idToken',
  'refreshToken',
  'access_token',
  'assertion',
  'token',
  'code',
  'RESEND_API_KEY',
  'BREVO_API_KEY',
  'EXPO_PUSH_ACCESS_TOKEN',
];

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : isProd ? 'info' : 'debug',
  transport: isProd ? undefined : { target: 'pino-pretty', options: { colorize: true } },
  redact: loggerRedactPaths,
});
