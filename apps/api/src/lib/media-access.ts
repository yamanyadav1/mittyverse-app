import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.ts';
import { prisma } from './prisma.ts';
import { verifyAccessToken, type TokenPayload } from './jwt.ts';
import { isStaff } from './roles.ts';
import { projectVisibilityFilter } from '../modules/projects/projects.service.ts';
import { galleryVisibilityFilter } from '../modules/gallery/gallery.service.ts';
import { studentFeedScope } from '../modules/lessons/lessons.service.ts';
import { ApiError } from '../utils/ApiError.ts';

import { mediaId, mediaUrl } from './media-url.ts';

const sessionHash = (token: string) => createHash('sha256').update(token).digest('hex');

/** File-scoped, short-lived delivery tickets support native Image/video and PDF renderers.
 * They never grant access to the API. Every download rechecks the session and resource.
 */
export function mediaResponses(req: Request, res: Response, next: NextFunction) {
  const original = res.json.bind(res);
  res.json = (body: unknown) => {
    if (!req.user) return original(body);
    const token = req.headers.authorization?.slice(7);
    if (!token) return original(body);
    const account = verifyAccessToken(token);
    const decoded = jwt.decode(token) as jwt.JwtPayload;
    const expires = Math.min(decoded.exp!, Math.floor(Date.now() / 1000) + 30 * 60);
    const tickets = new Map<string, string>();
    function decorate(value: unknown): unknown {
      if (typeof value === 'string') {
        const id = mediaId(value);
        if (!id) return value;
        if (!tickets.has(id)) {
          const ticket = jwt.sign(
            {
              sub: account.sub,
              role: account.role,
              version: account.version ?? 0,
              session: sessionHash(token!),
              file: id,
              child: req.parentId ? req.user!.sub : undefined,
              exp: expires,
            },
            env.JWT_SECRET,
            { algorithm: 'HS256', audience: 'mittyverse-media' },
          );
          tickets.set(id, mediaUrl(id) + '?ticket=' + ticket);
        }
        return tickets.get(id)!;
      }
      if (Array.isArray(value)) return value.map(decorate);
      if (value && typeof value === 'object' && !(value instanceof Date))
        return Object.fromEntries(
          Object.entries(value).map(([key, entry]) => [key, decorate(entry)]),
        );
      return value;
    }
    return original(decorate(body));
  };
  next();
}

export async function mediaViewer(req: Request, file: string): Promise<TokenPayload> {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : undefined;
  let viewer: TokenPayload;
  let hash: string;
  let child: string | undefined;
  try {
    if (bearer) {
      viewer = verifyAccessToken(bearer);
      hash = sessionHash(bearer);
      child = typeof req.headers['x-child-id'] === 'string' ? req.headers['x-child-id'] : undefined;
    } else {
      if (typeof req.query.ticket !== 'string') throw new Error('Missing ticket');
      const ticket = jwt.verify(req.query.ticket, env.JWT_SECRET, {
        algorithms: ['HS256'],
        audience: 'mittyverse-media',
      });
      if (
        typeof ticket === 'string' ||
        ticket.file !== file ||
        typeof ticket.sub !== 'string' ||
        typeof ticket.session !== 'string' ||
        typeof ticket.exp !== 'number' ||
        !['STUDENT', 'PARENT', 'MENTOR', 'ADMIN'].includes(ticket.role)
      )
        throw new Error('Invalid ticket');
      viewer = { sub: ticket.sub, role: ticket.role, version: ticket.version };
      hash = ticket.session;
      child = ticket.child;
    }
  } catch {
    throw ApiError.unauthorized('Media access expired. Refresh this screen.');
  }
  const [account, revoked] = await Promise.all([
    prisma.user.findUnique({
      where: { id: viewer.sub },
      select: { role: true, sessionVersion: true },
    }),
    prisma.revokedSession.findUnique({ where: { tokenHash: hash }, select: { tokenHash: true } }),
  ]);
  if (
    !account ||
    revoked ||
    account.role !== viewer.role ||
    account.sessionVersion !== (viewer.version ?? 0)
  )
    throw ApiError.unauthorized();
  if (child && viewer.role === 'PARENT') {
    const link = await prisma.parentLink.findUnique({
      where: { parentId_childId: { parentId: viewer.sub, childId: child } },
    });
    if (!link) throw ApiError.forbidden();
    return { sub: child, role: 'STUDENT' };
  }
  return viewer;
}

/** Resolve current database references, so deleting a file or changing visibility takes effect immediately. */
export async function canReadMedia(viewer: TokenPayload, url: string): Promise<boolean> {
  const [profile, project, gallery, submission] = await Promise.all([
    prisma.user.findFirst({
      where: { OR: [{ avatarUrl: url }, { coverUrl: url }] },
      select: { id: true },
    }),
    prisma.project.findFirst({
      where: { coverUrl: url, ...projectVisibilityFilter(viewer) },
      select: { id: true },
    }),
    prisma.galleryItem.findFirst({
      where: { url, ...galleryVisibilityFilter(viewer) },
      select: { id: true },
    }),
    prisma.submissionFile.findFirst({
      where: { url, ...(isStaff(viewer.role) ? {} : { submission: { studentId: viewer.sub } }) },
      select: { id: true },
    }),
  ]);
  if (profile || project || gallery || submission) return true;
  if (isStaff(viewer.role))
    return !!(await prisma.video.findFirst({
      where: { OR: [{ url }, { thumbnailUrl: url }] },
      select: { id: true },
    }));
  const students =
    viewer.role === 'PARENT'
      ? (
          await prisma.parentLink.findMany({
            where: { parentId: viewer.sub },
            select: { childId: true },
          })
        ).map((link) => link.childId)
      : viewer.role === 'STUDENT'
        ? [viewer.sub]
        : [];
  for (const student of students) {
    if (student !== viewer.sub && (await canReadMedia({ sub: student, role: 'STUDENT' }, url)))
      return true;
    const scope = await studentFeedScope(student);
    const video = await prisma.video.findFirst({
      where: {
        ...scope.content,
        AND: [
          { OR: [{ url }, { thumbnailUrl: url }] },
          { OR: [{ lessonId: null }, { lesson: scope.lesson }] },
        ],
      },
      select: { id: true },
    });
    if (video) return true;
  }
  return false;
}
