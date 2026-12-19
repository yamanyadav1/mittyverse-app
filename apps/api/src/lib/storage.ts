import { pipeline } from 'node:stream/promises';
import fs from 'node:fs';
import sharp from 'sharp';

import { ApiError } from '../utils/ApiError.ts';
import { mediaBucket } from './media-db.ts';
import { mediaUrl } from './media-url.ts';

export interface StoredFile {
  url: string;
  /** Optional poster frame for videos. */
  thumbnailUrl?: string;
}

/** Validate locally, stream into MongoDB GridFS, then remove the temporary file. */
export async function storeUpload(file: Express.Multer.File): Promise<StoredFile> {
  try {
    await validateUpload(file);
    const bucket = await mediaBucket();
    const upload = bucket.openUploadStream(file.filename, {
      metadata: { contentType: file.mimetype },
    });
    try {
      await pipeline(fs.createReadStream(file.path), upload);
    } catch (error) {
      await bucket.delete(upload.id).catch(() => undefined);
      throw error;
    }
    return { url: mediaUrl(upload.id.toHexString()) };
  } finally {
    await fs.promises.unlink(file.path).catch(() => undefined);
  }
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
