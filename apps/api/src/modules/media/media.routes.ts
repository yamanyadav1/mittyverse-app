import { Router, type Request, type Response } from 'express';
import { ObjectId } from 'mongodb';
import { mediaBucket } from '../../lib/media-db.ts';
import { canReadMedia, mediaViewer } from '../../lib/media-access.ts';
import { mediaUrl } from '../../lib/media-url.ts';
import { ApiError } from '../../utils/ApiError.ts';

/** Single ranges cover native video seeking without buffering whole movies in memory. */
export function byteRange(header: string | undefined, length: number) {
  if (!header) return undefined;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const suffix = !match[1];
  const start = suffix ? Math.max(0, length - Number(match[2])) : Number(match[1]);
  const end = suffix || !match[2] ? length - 1 : Math.min(Number(match[2]), length - 1);
  return Number.isSafeInteger(start) &&
    Number.isSafeInteger(end) &&
    start >= 0 &&
    start <= end &&
    start < length
    ? { start, end }
    : null;
}

export const mediaRoutes = Router().get('/:id', deliver).head('/:id', deliver);
async function deliver(req: Request, res: Response) {
  const id = String(req.params.id);
  if (!/^[a-f0-9]{24}$/.test(id)) throw ApiError.notFound('File');
  const viewer = await mediaViewer(req, id);
  if (!(await canReadMedia(viewer, mediaUrl(id)))) throw ApiError.notFound('File');
  const bucket = await mediaBucket();
  const file = await bucket.find({ _id: new ObjectId(id) }).next();
  if (!file) throw ApiError.notFound('File');
  const range = byteRange(req.headers.range, file.length);
  res.set({
    'Content-Type': String(file.metadata?.contentType ?? 'application/octet-stream'),
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
  });
  if (range === null) {
    res.set('Content-Range', `bytes */${file.length}`).status(416).end();
    return;
  }
  const start = range?.start ?? 0;
  const end = range?.end ?? file.length - 1;
  res.set('Content-Length', String(Math.max(0, end - start + 1)));
  if (range) res.status(206).set('Content-Range', `bytes ${start}-${end}/${file.length}`);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  const stream = bucket.openDownloadStream(file._id, { start, end: end + 1 });
  res.on('close', () => stream.destroy());
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}
