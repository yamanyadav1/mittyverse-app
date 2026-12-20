import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';

import { env } from './config/env.ts';
import { logger } from './lib/logger.ts';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.ts';
import { mediaResponses } from './lib/media-access.ts';
import { apiRouter } from './routes.ts';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'node:url';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  // Allow the mobile app / web to load uploaded media from another origin.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      // Native apps send no Origin header; browsers must be in the allow-list.
      origin: (origin, cb) => cb(null, !origin || env.CORS_ORIGINS.includes(origin)),
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(pinoHttp({ logger, autoLogging: env.NODE_ENV !== 'test' }));
  app.use('/api/v1', (_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  app.use(
    '/api/v1',
    rateLimit({
      windowMs: 15 * 60_000,
      limit: 3000,
      standardHeaders: true,
      skip: (req) => req.path === '/health',
      message: {
        error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' },
      },
    }),
  );
  const uploadsLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: 40,
    standardHeaders: true,
    message: {
      error: { code: 'RATE_LIMITED', message: 'Too many uploads. Please try again later.' },
    },
  });
  app.use('/api/v1', (req, res, next) =>
    req.is('multipart/form-data') ? uploadsLimit(req, res, next) : next(),
  );

  // Temporary uploads are never served publicly.
  // Only this fixed, public company logo is exposed; never uploaded user media.
  app.get('/api/v1/brand/mittyverse-logo.png', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=86400');
    res.sendFile(fileURLToPath(new URL('../assets/email-logo.png', import.meta.url)));
  });
  app.use('/api/v1', mediaResponses);
  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
