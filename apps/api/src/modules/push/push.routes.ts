import { Router } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { sendPushTest } from './push.worker.ts';

import { prisma } from '../../lib/prisma.ts';
import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { currentUser, ok, validated } from '../../utils/http.ts';

const deviceSchema = z.object({
  token: z
    .string()
    .max(200)
    .regex(/^(?:Expo|Exponent)PushToken\[[\w-]+\]$/),
});

export const pushRoutes = Router()
  .use(authenticate, authorize('STUDENT', 'PARENT', 'ADMIN', 'MENTOR'))
  .post(
    '/test',
    rateLimit({
      windowMs: 15 * 60_000,
      limit: 3,
      keyGenerator: (req) => currentUser(req).sub,
      message: { error: { message: 'Wait before sending another test notification.' } },
    }),
    async (req, res) => {
      ok(res, await sendPushTest(currentUser(req).sub));
    },
  )
  .put('/device', validate({ body: deviceSchema }), async (req, res) => {
    const userId = currentUser(req).sub;
    const { token } = validated<z.infer<typeof deviceSchema>>(req, 'body');
    await prisma.pushDevice.upsert({
      where: { token },
      create: { token, userId },
      update: { userId },
    });
    ok(res, { registered: true });
  })
  .delete('/device', validate({ body: deviceSchema }), async (req, res) => {
    const { token } = validated<z.infer<typeof deviceSchema>>(req, 'body');
    await prisma.pushDevice.deleteMany({ where: { token, userId: currentUser(req).sub } });
    res.sendStatus(204);
  });
