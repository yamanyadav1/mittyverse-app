import { createApp } from './app.ts';
import { env } from './config/env.ts';
import { logger } from './lib/logger.ts';
import { closeMediaDb } from './lib/media-db.ts';
import { prisma } from './lib/prisma.ts';
import { startPushWorker } from './modules/push/push.worker.ts';

const stopPushWorker = startPushWorker();

const server = createApp().listen(env.PORT, () => {
  logger.info(`🚀 Mittyverse API running on http://localhost:${env.PORT}/api/v1`);
});

// Graceful shutdown so in-flight requests finish and DB connections close.
async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down...`);
  const pendingPush = stopPushWorker();
  server.close(async () => {
    await pendingPush;
    await prisma.$disconnect();
    await closeMediaDb();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
