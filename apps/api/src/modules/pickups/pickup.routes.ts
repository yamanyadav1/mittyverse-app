import { Router, type Request } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';

import { prisma } from '../../lib/prisma.ts';
import { authenticate, authorize } from '../../middlewares/authenticate.ts';
import { validate } from '../../middlewares/validate.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import {
  cancel,
  checkPass,
  collect,
  getCard,
  issue,
  notices,
  portrait,
  savePhoto,
} from './pickup.service.ts';

const limit = (count: number) =>
  rateLimit({
    windowMs: 5 * 60_000,
    limit: count,
    keyGenerator: (req) => currentUser(req).sub,
    message: { error: { message: 'Too many pickup requests. Try again in a few minutes.' } },
  });
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 3, fieldSize: 512 },
}).single('file');
const parent = authorize('PARENT');
const staff = authorize('ADMIN', 'MENTOR');
const day = z.object({ day: z.iso.date() }).strict();
const name = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^(?=.*\p{L})[\p{L}\p{M} .’'-]+$/u, 'Enter a name or relationship using letters.');
const guest = day.extend({ guestName: name, relationship: name });
const code = z.object({ code: z.string().regex(/^\d{8}$/) });
const confirmation = code.extend({ id: z.string().min(1), checkedIdentity: z.literal(true) });
const family = (req: Request) => ({
  parentId: currentUser(req).sub,
  childId: String(req.params.childId),
});

export const pickupRoutes = Router()
  .use(authenticate, authorize('PARENT', 'ADMIN', 'MENTOR'), async (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    const { sub, role } = currentUser(req);
    const account = await prisma.user.findUnique({ where: { id: sub }, select: { role: true } });
    if (account?.role !== role) throw ApiError.forbidden();
    next();
  })
  .get('/notices', staff, async (_req, res) => ok(res, await notices()))
  .post('/check', staff, limit(30), validate({ body: code }), async (req, res) => {
    ok(res, await checkPass(validated<z.infer<typeof code>>(req, 'body').code));
  })
  .post('/collect', staff, limit(30), validate({ body: confirmation }), async (req, res) => {
    const input = validated<z.infer<typeof confirmation>>(req, 'body');
    await collect(input.id, input.code, currentUser(req).sub);
    ok(res, { collected: true });
  })
  .get('/card/:childId', parent, async (req, res) => ok(res, await getCard(family(req))))
  .post('/card/:childId/photo/:who', parent, limit(16), upload, async (req, res) => {
    const who = req.params.who;
    if (who !== 'child' && who !== 'parent') throw ApiError.badRequest('Invalid photo type.');
    await savePhoto(family(req), who, await portrait(req.file));
    ok(res, { saved: true });
  })
  .post('/card/:childId/self', parent, limit(12), validate({ body: day }), async (req, res) => {
    created(res, await issue(family(req), validated<z.infer<typeof day>>(req, 'body').day));
  })
  .post(
    '/card/:childId/guest',
    parent,
    limit(12),
    upload,
    validate({ body: guest }),
    async (req, res) => {
      const { day: date, ...person } = validated<z.infer<typeof guest>>(req, 'body');
      created(
        res,
        await issue(family(req), date, { ...person, guestPhoto: await portrait(req.file) }),
      );
    },
  )
  .delete('/card/:childId/:id', parent, async (req, res) => {
    await cancel(family(req), String(req.params.id));
    res.status(204).end();
  });
