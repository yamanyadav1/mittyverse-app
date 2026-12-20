import express from 'express';
import pino from 'pino';
import { pinoHttp } from 'pino-http';
import request from 'supertest';
import { expect, it } from 'vitest';
import { loggerRedactPaths } from './logger.ts';

it('keeps email-action codes, media tickets and redirect credentials out of HTTP logs', async () => {
  const lines: string[] = [];
  const logger = pino(
    { redact: loggerRedactPaths },
    {
      write: (line) => {
        lines.push(line);
      },
    },
  );
  const app = express();
  app.use(pinoHttp({ logger }));
  app.get('/callback', (_req, res) => {
    res.cookie('session', 'fake-response-cookie');
    res.redirect('https://example.test/complete?oobCode=fake-redirect-code');
  });
  await request(app)
    .get('/callback?oobCode=fake-action-code&ticket=fake-media-ticket&challenge=fake-challenge')
    .set('Authorization', 'Bearer fake-session-token')
    .set('Cookie', 'session=fake-request-cookie')
    .set('Referer', 'https://example.test/?ticket=fake-referrer-ticket')
    .expect(302);
  expect(lines.length).toBeGreaterThan(0);
  const output = lines.join('\n');
  for (const secret of [
    'fake-action-code',
    'fake-media-ticket',
    'fake-challenge',
    'fake-session-token',
    'fake-response-cookie',
    'fake-request-cookie',
    'fake-referrer-ticket',
    'fake-redirect-code',
  ]) {
    expect(output).not.toContain(secret);
  }
  expect(JSON.parse(lines[0]!).res.statusCode).toBe(302);
});
