import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import multer from 'multer';

import { env } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';

export const uploadRoot = path.resolve(env.UPLOAD_DIR);
fs.mkdirSync(uploadRoot, { recursive: true });

/**
 * Local disk storage for development.
 * In production swap this for S3 / Cloudinary / GCS (only `publicUrl` needs to change).
 */
const storage = multer.diskStorage({
  destination: uploadRoot,
  filename: (_req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname)}`),
});

type Kind = 'image' | 'video';

function makeUploader(kinds: Kind[], maxMb: number) {
  return multer({
    storage,
    limits: { fileSize: maxMb * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (kinds.some((k) => file.mimetype.startsWith(`${k}/`))) return cb(null, true);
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

export const publicUrl = (file: Express.Multer.File) =>
  `${env.PUBLIC_BASE_URL}/uploads/${file.filename}`;
