import { GridFSBucket, MongoClient } from 'mongodb';
import { env } from '../config/env.ts';

// A single shared connection pool for file storage; never one connection per request.
const client = new MongoClient(env.MONGODB_URI);
let connection: Promise<MongoClient> | undefined;
export async function mediaDb() {
  connection ??= client.connect().catch((error) => {
    connection = undefined;
    throw error;
  });
  return (await connection).db();
}
export async function mediaBucket() {
  return new GridFSBucket(await mediaDb(), { bucketName: 'media' });
}
export async function closeMediaDb() {
  await client.close();
  connection = undefined;
}
