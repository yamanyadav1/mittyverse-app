import 'dotenv/config';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { BSON } from 'mongodb';
import { mediaBucket, mediaDb, closeMediaDb } from '../src/lib/media-db.ts';
import { mediaUrl } from '../src/lib/media-url.ts';

// Explicit cloud allow-list; never fetch arbitrary database URLs or follow redirects.
const cloud = process.env.MIGRATION_CLOUD_NAME;
const apply = process.argv.includes('--apply');
const backup = process.argv.find((value) => value.startsWith('--backup='))?.slice(9);
if (!cloud || !/^[a-z0-9_-]+$/.test(cloud)) throw new Error('Set MIGRATION_CLOUD_NAME');
if (apply && !backup) throw new Error('Provide --backup=<new private backup file>');
const fields: Record<string, string[]> = {
  User: ['avatarUrl', 'coverUrl'],
  GalleryItem: ['url'],
  Project: ['coverUrl'],
  Video: ['url', 'thumbnailUrl'],
  SubmissionFile: ['url'],
};
function eligible(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.pathname.startsWith('/' + cloud + '/')
    );
  } catch {
    return false;
  }
}
try {
  const db = await mediaDb();
  const bucket = await mediaBucket();
  const selected = [];
  const sources = new Set<string>();
  for (const [name, keys] of Object.entries(fields)) {
    const rows = await db
      .collection(name)
      .find({ $or: keys.map((key) => ({ [key]: { $regex: '^https://res\\.cloudinary\\.com/' } })) })
      .toArray();
    for (const row of rows) {
      const matches = keys.filter((key) => eligible(row[key]));
      if (!matches.length) continue;
      selected.push({ collection: name, row, fields: matches });
      matches.forEach((key) => sources.add(row[key] as string));
    }
  }
  console.log(
    JSON.stringify({
      mode: apply ? 'apply' : 'preview',
      references: selected.reduce((n, entry) => n + entry.fields.length, 0),
      uniqueFiles: sources.size,
    }),
  );
  if (apply) {
    await fs.writeFile(backup!, BSON.EJSON.stringify(selected, { relaxed: false }), {
      flag: 'wx',
      mode: 0o600,
    });
    const mappings = new Map<string, string>();
    for (const source of sources) {
      const key = createHash('sha256').update(source).digest('hex');
      let stored = await bucket.find({ 'metadata.migrationKey': key }).next();
      if (!stored) {
        const response = await fetch(source, {
          redirect: 'error',
          signal: AbortSignal.timeout(120_000),
        });
        const type = response.headers.get('content-type')?.split(';')[0] ?? '';
        if (
          !response.ok ||
          !response.body ||
          !/^(image\/(jpeg|png|webp|gif|avif)|video\/(mp4|webm|quicktime|3gpp))$/.test(type)
        )
          throw new Error('Source unavailable or unsupported; database reference left unchanged');
        const upload = bucket.openUploadStream(key, {
          metadata: { contentType: type, migrationKey: key, source },
        });
        const hash = createHash('sha256');
        let bytes = 0;
        const limit = new Transform({
          transform(chunk: Buffer, _encoding, callback) {
            bytes += chunk.length;
            if (bytes > 100 * 1024 * 1024) {
              callback(new Error('Migration file exceeds 100 MB'));
              return;
            }
            hash.update(chunk);
            callback(null, chunk);
          },
        });
        try {
          await pipeline(Readable.fromWeb(response.body as never), limit, upload);
          const actual = createHash('sha256');
          for await (const chunk of bucket.openDownloadStream(upload.id)) actual.update(chunk);
          const checksum = hash.digest('hex');
          if (actual.digest('hex') !== checksum) throw new Error('GridFS checksum mismatch');
          await db
            .collection('media.files')
            .updateOne({ _id: upload.id }, { $set: { 'metadata.sha256': checksum } });
          stored = await bucket.find({ _id: upload.id }).next();
        } catch (error) {
          await bucket.delete(upload.id).catch(() => undefined);
          throw error;
        }
      }
      if (!stored?.metadata?.sha256) throw new Error('Unverified migration copy; stopped');
      const verify = createHash('sha256');
      for await (const chunk of bucket.openDownloadStream(stored._id)) verify.update(chunk);
      if (verify.digest('hex') !== stored.metadata.sha256)
        throw new Error('Stored copy checksum mismatch');
      mappings.set(source, mediaUrl(stored._id.toHexString()));
    }
    // Copy/verify every file first; update only matching old fields, preserving concurrent edits.
    let updated = 0;
    for (const entry of selected)
      for (const field of entry.fields) {
        const original = entry.row[field] as string;
        const result = await db
          .collection(entry.collection)
          .updateOne(
            { _id: entry.row._id, [field]: original },
            { $set: { [field]: mappings.get(original) } },
          );
        updated += result.modifiedCount;
      }
    console.log(
      JSON.stringify({
        verifiedFiles: mappings.size,
        updatedReferences: updated,
        cloudinaryOriginalsDeleted: false,
      }),
    );
  }
} finally {
  await closeMediaDb();
}
