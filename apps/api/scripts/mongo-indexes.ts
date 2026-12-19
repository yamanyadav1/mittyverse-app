import 'dotenv/config';
import fs from 'node:fs';
import { MongoClient } from 'mongodb';

/** Non-destructive index setup; nullable unique keys use partial indexes. */
export async function initializeMongo(uri: string) {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    const schema = fs.readFileSync(new URL('../prisma/schema.prisma', import.meta.url), 'utf8');
    const existing = new Set(
      (await db.listCollections({}, { nameOnly: true }).toArray()).map((row) => row.name),
    );
    for (const match of schema.matchAll(/model\s+(\w+)\s*\{([\s\S]*?)\n\}/g)) {
      const name = match[1]!;
      const body = match[2]!;
      if (!existing.has(name)) await db.createCollection(name);
      const collection = db.collection(name);
      const fields = [...body.matchAll(/^\s*(\w+)\s+(\w+)(\??)([^\n]*)/gm)];
      for (const field of fields) {
        const [, key, type, optional, attributes] = field;
        if (!attributes?.includes('@unique')) continue;
        const bsonType = type === 'DateTime' ? 'date' : type === 'Int' ? 'int' : 'string';
        await collection.createIndex(
          { [key!]: 1 },
          {
            unique: true,
            name: `${name}_${key}_key`,
            ...(optional ? { partialFilterExpression: { [key!]: { $type: bsonType } } } : {}),
          },
        );
      }
      for (const index of body.matchAll(/@@(unique|index)\(\[([^\]]+)\]\)/g)) {
        const keys = index[2]!.split(',').map((key) => key.trim());
        if (!keys.every((key) => /^\w+$/.test(key)))
          throw new Error('Unsupported index specification');
        await collection.createIndex(Object.fromEntries(keys.map((key) => [key, 1])), {
          name: `${name}_${keys.join('_')}_${index[1] === 'unique' ? 'key' : 'idx'}`,
          unique: index[1] === 'unique',
        });
      }
    }
  } finally {
    await client.close();
  }
}

if (
  import.meta.url === new URL(process.argv[1]!, 'file:///').href ||
  process.argv[1]?.replaceAll('\\', '/').endsWith('/mongo-indexes.ts')
) {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI');
  initializeMongo(process.env.MONGODB_URI)
    .then(() => console.log('MongoDB collections and indexes ready.'))
    .catch((error: unknown) => {
      console.error(
        'MongoDB initialization failed:',
        error instanceof Error ? error.name : 'UnknownError',
      );
      process.exitCode = 1;
    });
}
