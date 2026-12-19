import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import pg from 'pg';

// PostgreSQL DATE and TIMESTAMP WITHOUT TIME ZONE must not inherit the laptop timezone.
pg.types.setTypeParser(1082, (value) => value);
pg.types.setTypeParser(1114, (value) => value);
const output = process.argv[2];
if (!output || !process.env.DATABASE_URL)
  throw new Error('Set DATABASE_URL and provide a backup file path');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const tables = await client.query<{ table_name: string }>(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name <> '_prisma_migrations' ORDER BY table_name",
  );
  const snapshot = {
    createdAt: new Date().toISOString(),
    tables: {} as Record<string, unknown[]>,
    fieldTypes: {} as Record<string, Record<string, number>>,
  };
  for (const { table_name: table } of tables.rows) {
    if (!/^\w+$/.test(table)) throw new Error('Unexpected table name');
    const result = await client.query(`SELECT * FROM "${table}"`);
    snapshot.tables[table] = result.rows;
    snapshot.fieldTypes[table] = Object.fromEntries(
      result.fields.map((field) => [field.name, field.dataTypeID]),
    );
  }
  await client.query('COMMIT');
  fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
  const bytes = JSON.stringify(snapshot);
  fs.writeFileSync(output, bytes, { flag: 'wx' });
  console.log(
    JSON.stringify({
      backup: path.resolve(output),
      sha256: createHash('sha256').update(bytes).digest('hex'),
      counts: Object.fromEntries(
        Object.entries(snapshot.tables).map(([key, rows]) => [key, rows.length]),
      ),
    }),
  );
} finally {
  await client.end();
}
