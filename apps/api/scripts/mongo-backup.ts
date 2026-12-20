import { config } from 'dotenv';
import { BSON, MongoClient, type Db } from 'mongodb';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const apiRoot = fileURLToPath(new URL('../', import.meta.url));
const repoRoot = path.resolve(apiRoot, '../..');
const sourceDatabase = 'mittyverse';

export function sourceClient(uri: string) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000, promoteLongs: false });
  if (client.db().databaseName !== sourceDatabase)
    throw new Error('Backup source must explicitly select the mittyverse database');
  return client;
}

export function localRestoreUri(uri: string) {
  // Restore drills can only write to a local MongoDB, never the Atlas cluster.
  if (!/^mongodb:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\/?$/.test(uri))
    throw new Error(
      'MONGO_RESTORE_URI must be a loopback MongoDB URI without options or a database',
    );
  return uri;
}

export function outsideRepository(directory: string, repository = repoRoot) {
  const relative = path.relative(repository, directory);
  if (!relative || (!relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)))
    throw new Error('Store backups outside the Git repository');
}

async function privateDirectory(parent: string) {
  const directory = await mkdtemp(path.join(parent, 'mittyverse-'), { encoding: 'utf8' });
  if (process.platform === 'win32') {
    const account = execFileSync('whoami.exe', [], { encoding: 'utf8' }).trim();
    execFileSync('icacls.exe', [directory, '/inheritance:r', '/grant:r', `${account}:(OI)(CI)F`], {
      stdio: 'pipe',
    });
  }
  return directory;
}

async function digest(file: string) {
  const hash = createHash('sha256');
  for await (const bytes of createReadStream(file)) hash.update(bytes);
  return hash.digest('hex');
}

async function snapshot(db: Db) {
  const collections: Record<string, { count: number; sha256: string; indexes: string }> = {};
  for (const info of (await db.listCollections({}, { nameOnly: true }).toArray()).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    if (info.name.startsWith('system.')) continue;
    const collection = db.collection(info.name);
    const hash = createHash('sha256');
    let count = 0;
    for await (const document of collection.find({}).sort({ _id: 1 })) {
      hash.update(BSON.serialize(document));
      count++;
    }
    const indexes = await collection.listIndexes().toArray();
    collections[info.name] = {
      count,
      sha256: hash.digest('hex'),
      indexes: BSON.EJSON.stringify(
        indexes.sort((a, b) => String(a.name).localeCompare(String(b.name))),
      ),
    };
  }
  return collections;
}

function tool(name: string, args: string[]) {
  // Tool errors can echo connection credentials; never forward raw output/errors.
  try {
    execFileSync(name, args, { stdio: 'pipe', maxBuffer: 32 * 1024 * 1024, windowsHide: true });
  } catch {
    throw new Error(
      `${name} failed. Check that MongoDB Database Tools are installed, credentials are valid and network access is available.`,
    );
  }
}

export async function backup(destination: string) {
  if (!path.isAbsolute(destination)) throw new Error('Provide an absolute backup destination');
  outsideRepository(path.resolve(destination));
  await mkdir(destination, { recursive: true, mode: 0o700 });
  outsideRepository(await realpath(destination));
  tool('mongodump', ['--version']);
  const uri = process.env.MONGODB_URI ?? '';
  const client = sourceClient(uri);
  const directory = await privateDirectory(destination);
  const configuration = path.join(directory, 'temporary-config.json');
  try {
    await client.connect();
    const before = await snapshot(client.db(sourceDatabase));
    await writeFile(configuration, JSON.stringify({ uri }), { mode: 0o600, flag: 'wx' });
    const archive = path.join(directory, 'database.archive.gz');
    tool('mongodump', [
      '--config=' + configuration,
      '--db=' + sourceDatabase,
      '--archive=' + archive,
      '--gzip',
    ]);
    const after = await snapshot(client.db(sourceDatabase));
    const unchanged = JSON.stringify(before) === JSON.stringify(after);
    const manifest = {
      format: 1,
      database: sourceDatabase,
      createdAt: new Date().toISOString(),
      archiveSha256: await digest(archive),
      collections: after,
      sourceUnchangedDuringBackup: unchanged,
      consistency:
        'Logical dump; not a point-in-time snapshot. Pause all writers for a consistent backup.',
    };
    await writeFile(path.join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2), {
      mode: 0o600,
      flag: 'wx',
    });
    console.log(
      JSON.stringify({
        backupDirectory: directory,
        sourceUnchangedDuringBackup: unchanged,
        restoreVerified: false,
      }),
    );
    if (!unchanged)
      throw new Error(
        'Source changed during backup. Keep this archive but repeat during a maintenance window before relying on it.',
      );
  } finally {
    await rm(configuration, { force: true });
    await client.close();
  }
}

export async function verifyRestore(directory: string) {
  const uri = localRestoreUri(process.env.MONGO_RESTORE_URI ?? 'mongodb://127.0.0.1:27017');
  const manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
  if (
    manifest.format !== 1 ||
    manifest.database !== sourceDatabase ||
    !manifest.sourceUnchangedDuringBackup
  )
    throw new Error('Unsupported or changing-source backup; repeat backup with writers paused');
  const archive = path.join(directory, 'database.archive.gz');
  if ((await digest(archive)) !== manifest.archiveSha256)
    throw new Error('Backup archive checksum mismatch');
  tool('mongorestore', ['--version']);
  const database = 'mittyverse_restore_' + randomUUID().replaceAll('-', '');
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000, promoteLongs: false });
  try {
    await client.connect();
    if ((await client.db(database).listCollections().toArray()).length)
      throw new Error('Restore target must be empty');
    tool('mongorestore', [
      '--uri=' + uri,
      '--archive=' + archive,
      '--gzip',
      '--nsInclude=mittyverse.*',
      '--nsFrom=mittyverse.*',
      '--nsTo=' + database + '.*',
      '--stopOnError',
    ]);
    if (
      JSON.stringify(await snapshot(client.db(database))) !== JSON.stringify(manifest.collections)
    )
      throw new Error('Restored documents or indexes differ from backup manifest');
    await writeFile(
      path.join(directory, 'restore-verification.json'),
      JSON.stringify({
        verifiedAt: new Date().toISOString(),
        archiveSha256: manifest.archiveSha256,
        database,
      }),
      { mode: 0o600, flag: 'wx' },
    );
    console.log(
      JSON.stringify({ restoreVerified: true, localDatabase: database, includesGridFS: true }),
    );
  } finally {
    // Keep the isolated restore for inspection; never delete a database automatically.
    await client.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  config({ path: path.join(apiRoot, '.env'), quiet: true });
  const [action, destination] = process.argv.slice(2);
  try {
    if (!destination)
      throw new Error(
        'Usage: mongo-backup.ts backup <absolute-outside-repo-dir> | verify <backup-dir>',
      );
    if (action === 'backup') await backup(destination);
    else if (action === 'verify') await verifyRestore(destination);
    else throw new Error('Choose backup or verify');
  } catch (error) {
    // Do not print driver errors: they can contain hostnames/connection credentials.
    console.error(
      error instanceof Error && !error.name.startsWith('Mongo') && !(error instanceof TypeError)
        ? error.message
        : 'Backup operation failed; check local tools, connection and permissions.',
    );
    process.exitCode = 1;
  }
}
