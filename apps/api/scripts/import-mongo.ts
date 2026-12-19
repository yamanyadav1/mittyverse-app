import 'dotenv/config';
import { MongoClient } from 'mongodb';
import { initializeMongo } from './mongo-indexes.ts';
import { documents, readSnapshot } from './migration-data.ts';

const file = process.argv[2];
const uri = process.env.MONGODB_URI;
if (!file || !uri) throw new Error('Set MONGODB_URI and provide the PostgreSQL backup file');
const snapshot = readSnapshot(file);
await initializeMongo(uri);
const client = new MongoClient(uri);
try {
  await client.connect();
  const db = client.db();
  // A new migration cannot overwrite any existing live MongoDB data.
  for (const name of Object.keys(snapshot.tables)) {
    if ((await db.collection(name).countDocuments({})) > 0)
      throw new Error(`Destination collection ${name} is not empty; import stopped`);
  }
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      for (const name of Object.keys(snapshot.tables)) {
        const rows = documents(snapshot, name);
        if (rows.length)
          await db.collection<Record<string, unknown>>(name).insertMany(rows, { session });
      }
    });
  } finally {
    await session.endSession();
  }
  console.log('Backup imported atomically. Run db:verify-mongo before switching the live app.');
} finally {
  await client.close();
}
