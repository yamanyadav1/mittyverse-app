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
  addMember,
  revokeMember,
  pickupDesk,
  approveVisitor,
  collectVisitor,
  familyLookup,
  cancel,
  getCard,
  requestVisitor,
  notices,
  portrait,
  savePhoto,
  saveParentCard,
  revokeParentCard,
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
  limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 4, fieldSize: 512 },
}).single('file');
const memberUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 2, fields: 4, fieldSize: 512 },
}).fields([
  { name: 'file', maxCount: 1 },
  { name: 'childFile', maxCount: 1 },
]);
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
const crop = z.string().max(400).optional();
const member = guest.omit({ day: true }).extend({ crop, childCrop: crop });
const visitor = guest.extend({ parentId: z.string().min(1).max(100) });
const presented = z.object({ number: z.string().regex(/^[FP][0-9A-F]{10}$/) });
const identity = z.object({ checkedIdentity: z.literal(true) });
const handover = presented.extend({
  checkedIdentity: z.literal(true),
  revision: z.string().length(64),
});
const family = (req: Request) => ({
  parentId: currentUser(req).sub,
  childId: String(req.params.childId),
});

export const pickupRoutes = Router()
  // Older APKs may still show these actions until the next OTA restart.
  .post(['/check', '/collect', '/card/:childId/self', '/card/:childId/guest'], (_req, res) => {
    res.status(410).json({
      error: {
        code: 'PICKUP_CODES_RETIRED',
        message:
          'Pickup codes have been retired. Update the app and ask staff to send a visitor photo for parent approval.',
      },
    });
  })
  .use(authenticate, authorize('PARENT', 'ADMIN', 'MENTOR'), async (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    const { sub, role } = currentUser(req);
    const account = await prisma.user.findUnique({ where: { id: sub }, select: { role: true } });
    if (account?.role !== role) throw ApiError.forbidden();
    next();
  })
  .get('/notices', staff, async (_req, res) => ok(res, await notices()))
  .get('/requests', parent, async (req, res) => ok(res, await notices(currentUser(req).sub)))
  .get('/desk/:childId', staff, async (req, res) =>
    ok(res, await pickupDesk(String(req.params.childId))),
  )
  .post(
    '/desk/:childId/visitor',
    staff,
    limit(15),
    upload,
    validate({ body: visitor }),
    async (req, res) => {
      const { parentId, day, ...person } = validated<z.infer<typeof visitor>>(req, 'body');
      created(
        res,
        await requestVisitor(
          { parentId, childId: String(req.params.childId) },
          day,
          { ...person, guestPhoto: await portrait(req.file) },
          currentUser(req).sub,
        ),
      );
    },
  )
  .post(
    '/desk/:childId/visitor/:id/collect',
    staff,
    validate({ body: identity }),
    async (req, res) => {
      await collectVisitor(String(req.params.childId), String(req.params.id), currentUser(req).sub);
      ok(res, { collected: true });
    },
  )
  .post(
    '/desk/:childId/check',
    staff,
    limit(30),
    validate({ body: presented }),
    async (req, res) => {
      ok(
        res,
        await familyLookup(
          String(req.params.childId),
          validated<z.infer<typeof presented>>(req, 'body').number,
        ),
      );
    },
  )
  .post(
    '/desk/:childId/collect',
    staff,
    limit(30),
    validate({ body: handover }),
    async (req, res) => {
      const { number, revision } = validated<z.infer<typeof handover>>(req, 'body');
      await familyLookup(String(req.params.childId), number, {
        revision,
        staffId: currentUser(req).sub,
      });
      ok(res, { collected: true });
    },
  )
  .post('/card/:childId/visitor/:id/approve', parent, async (req, res) => {
    await approveVisitor(family(req), String(req.params.id));
    ok(res, { approved: true });
  })
  .post(
    ['/card/:childId/members', '/card/:childId/members/:number'],
    parent,
    limit(16),
    memberUpload,
    validate({ body: member }),
    async (req, res) => {
      const files = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
      const existing = req.params.number
        ? await prisma.familyPickupCard.findFirst({
            where: { ...family(req), number: String(req.params.number) },
            select: { photo: true },
          })
        : null;
      if (req.params.number && !existing) throw ApiError.notFound('Family card');
      const person = validated<z.infer<typeof member>>(req, 'body');
      created(
        res,
        await addMember(
          family(req),
          {
            ...person,
            guestPhoto: files.file?.[0]
              ? await portrait(files.file[0], person.crop)
              : (existing?.photo ?? (await portrait(undefined))),
            ...(files.childFile?.[0]
              ? { childPhoto: await portrait(files.childFile[0], person.childCrop) }
              : {}),
          },
          req.params.number ? String(req.params.number) : undefined,
        ),
      );
    },
  )
  .post(
    '/card/:childId/primary',
    parent,
    limit(16),
    memberUpload,
    validate({ body: member.partial() }),
    async (req, res) => {
      const files = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
      const person = validated<z.infer<typeof member>>(req, 'body');
      await saveParentCard(family(req), {
        guestName: person.guestName,
        relationship: person.relationship,
        ...(files.file?.[0] ? { parentPhoto: await portrait(files.file[0], person.crop) } : {}),
        ...(files.childFile?.[0]
          ? { childPhoto: await portrait(files.childFile[0], person.childCrop) }
          : {}),
      });
      ok(res, { saved: true });
    },
  )
  .delete('/card/:childId/primary', parent, async (req, res) => {
    await revokeParentCard(family(req));
    res.status(204).end();
  })
  .delete('/card/:childId/members/:number', parent, async (req, res) => {
    await revokeMember(family(req), String(req.params.number));
    res.status(204).end();
  })
  .get('/card/:childId', parent, async (req, res) => ok(res, await getCard(family(req))))
  .post('/card/:childId/photo/:who', parent, limit(16), upload, async (req, res) => {
    const who = req.params.who;
    if (who !== 'child' && who !== 'parent') throw ApiError.badRequest('Invalid photo type.');
    await savePhoto(family(req), who, await portrait(req.file));
    ok(res, { saved: true });
  })
  .delete('/card/:childId/:id', parent, async (req, res) => {
    await cancel(family(req), String(req.params.id));
    res.status(204).end();
  });
