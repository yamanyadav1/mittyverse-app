import 'dotenv/config';
import { MongoClient } from 'mongodb';
import { documents, readSnapshot } from './migration-data.ts';
import { isDeepStrictEqual } from 'node:util';

const file = process.argv[2];
if (!file || !process.env.MONGODB_URI) throw new Error('Set MONGODB_URI and provide a backup file');
const snapshot = readSnapshot(file);
const client = new MongoClient(process.env.MONGODB_URI);
try {
  await client.connect();
  let verified = 0;
  for (const name of Object.keys(snapshot.tables)) {
    const expected = documents(snapshot, name);
    const actual = await client.db().collection(name).find({}).toArray();
    if (actual.length !== expected.length) throw new Error('Record count mismatch: ' + name);
    const lookup = new Map(actual.map((row) => [String(row._id), row]));
    for (const row of expected)
      if (!isDeepStrictEqual(row, lookup.get(String(row._id))))
        throw new Error('Record content mismatch: ' + name);
    verified += expected.length;
  }
  console.log(
    JSON.stringify({
      verified: true,
      collections: Object.keys(snapshot.tables).length,
      records: verified,
    }),
  );
} finally {
  await client.close();
}
