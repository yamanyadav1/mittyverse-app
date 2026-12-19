import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import multer from 'multer';

import { env } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';

export const uploadRoot = path.resolve(env.UPLOAD_DIR);
fs.mkdirSync(uploadRoot, { recursive: true });

/**
 * Files land on disk first; `storeUpload` (lib/storage.ts) then validates them, streams
 * them into MongoDB GridFS and removes the temporary copy.
 */
const storage = multer.diskStorage({
  destination: uploadRoot,
  filename: (_req, file, cb) => cb(null, `${randomUUID()}${extensions[file.mimetype] ?? '.bin'}`),
});
const extensions: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'image/heic': '.heic',
  'image/heif': '.heif',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
  'video/3gpp': '.3gp',
};

type Kind = 'image' | 'video';

function makeUploader(kinds: Kind[], maxMb: number) {
  return multer({
    storage,
    limits: {
      fileSize: maxMb * 1024 * 1024,
      files: 1,
      fields: 30,
      fieldSize: 16 * 1024,
      parts: 32,
    },
    fileFilter: (_req, file, cb) => {
      if (extensions[file.mimetype] && kinds.some((k) => file.mimetype.startsWith(`${k}/`)))
        return cb(null, true);
      cb(ApiError.badRequest(`Only ${kinds.join(' or ')} files are allowed`));
    },
  });
}

export const uploadImage = makeUploader(['image'], 10);
export const uploadVideo = makeUploader(['video'], env.MAX_UPLOAD_MB);
/** Photos or videos (student gallery). */
export const uploadMedia = makeUploader(['image', 'video'], env.MAX_UPLOAD_MB);

export const mediaTypeOf = (file: Express.Multer.File) =>
  file.mimetype.startsWith('video/') ? ('VIDEO' as const) : ('IMAGE' as const);
