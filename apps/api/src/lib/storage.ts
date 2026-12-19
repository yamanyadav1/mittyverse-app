import { createHash } from 'node:crypto';
import fs from 'node:fs';
import sharp from 'sharp';

import { env } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';
import { logger } from './logger.ts';

export interface StoredFile {
  url: string;
  /** Poster frame for videos (Cloudinary only). */
  thumbnailUrl?: string;
}

/** Parses CLOUDINARY_URL = cloudinary://<api_key>:<api_secret>@<cloud_name>. */
function cloudinaryConfig() {
  if (!env.CLOUDINARY_URL) return null;
  const u = new URL(env.CLOUDINARY_URL);
  return {
    cloudName: u.hostname,
    apiKey: decodeURIComponent(u.username),
    apiSecret: decodeURIComponent(u.password),
  };
}

const cloudinary = cloudinaryConfig();

/** True when uploads go to Cloudinary (production) instead of the local disk. */
export const usesCloudStorage = !!cloudinary;

async function uploadToCloudinary(file: Express.Multer.File): Promise<StoredFile> {
  const { cloudName, apiKey, apiSecret } = cloudinary!;
  const folder = 'mittyverse';
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex');

  const form = new FormData();
  form.append('file', await fs.openAsBlob(file.path, { type: file.mimetype }), file.originalname);
  form.append('api_key', apiKey);
  form.append('timestamp', timestamp);
  form.append('folder', folder);
  form.append('signature', signature);

  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
      method: 'POST',
      body: form,
    });
    const body = (await res.json()) as {
      secure_url?: string;
      resource_type?: string;
      error?: { message: string };
    };
    if (!res.ok || !body.secure_url) {
      logger.error({ status: res.status, error: body.error }, 'Cloudinary upload failed');
      throw ApiError.badRequest('Upload failed, please try again');
    }
    const thumbnailUrl =
      body.resource_type === 'video'
        ? body.secure_url.replace('/upload/', '/upload/so_1,w_640/').replace(/\.\w+$/, '.jpg')
        : undefined;
    return { url: body.secure_url, thumbnailUrl };
  } finally {
    // The temp file on disk is no longer needed either way.
    fs.promises.unlink(file.path).catch(() => undefined);
  }
}

/**
 * Saves an uploaded file and returns its public URL.
 * Uses Cloudinary when CLOUDINARY_URL is set, otherwise serves it from /uploads.
 */
export async function storeUpload(file: Express.Multer.File): Promise<StoredFile> {
  try {
    await validateUpload(file);
  } catch (error) {
    await fs.promises.unlink(file.path).catch(() => undefined);
    throw error;
  }
  if (cloudinary) return uploadToCloudinary(file);
  return { url: `${env.PUBLIC_BASE_URL}/uploads/${file.filename}` };
}

/** Verify file bytes; a browser-supplied MIME type is not proof of an image/video. */
export async function validateUpload(file: Express.Multer.File) {
  try {
    if (file.mimetype.startsWith('image/')) {
      if (file.size > 10 * 1024 * 1024) throw new Error('Too large');
      const image = sharp(file.path, { limitInputPixels: 40_000_000 });
      const info = await image.metadata();
      if (!['jpeg', 'png', 'webp', 'gif', 'heif', 'avif'].includes(info.format))
        throw new Error('Invalid image');
      const output = await image.rotate().jpeg({ quality: 85 }).toBuffer();
      const destination = file.path.replace(/\.[^.]+$/, '') + '.jpg';
      await fs.promises.writeFile(destination, output);
      if (destination !== file.path) await fs.promises.unlink(file.path);
      file.path = destination;
      file.filename = destination.split(/[\\/]/).pop()!;
      file.originalname = file.filename;
      file.mimetype = 'image/jpeg';
      file.size = output.length;
      return;
    }
    const handle = await fs.promises.open(file.path, 'r');
    const header = Buffer.alloc(64);
    try {
      await handle.read(header, 0, header.length, 0);
    } finally {
      await handle.close();
    }
    const mp4 = header.toString('ascii', 4, 8) === 'ftyp';
    const webm = header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    if (!(file.mimetype === 'video/webm' ? webm : mp4)) throw new Error('Invalid video');
  } catch {
    throw ApiError.badRequest(
      'Choose a valid photo (up to 10 MB) or an MP4, MOV, WebM or 3GP video.',
    );
  }
}
