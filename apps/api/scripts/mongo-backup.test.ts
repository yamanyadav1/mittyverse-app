import path from 'node:path';
import { expect, it } from 'vitest';
import { localRestoreUri, outsideRepository, sourceClient } from './mongo-backup.ts';

it('accepts explicit replica-set source URIs without using the browser URL parser', () => {
  const client = sourceClient('mongodb://user:dummy@host1:27017,host2:27017/mittyverse?tls=true&replicaSet=test');
  expect(client.db().databaseName).toBe('mittyverse');
});

it.each(['mongodb://localhost', 'mongodb://localhost/other'])('rejects unintended source database %s', (uri) => {
  expect(() => sourceClient(uri)).toThrow('Backup source must explicitly select');
});

it.each([
  'mongodb+srv://example.test/mittyverse',
  'mongodb://example.test',
  'mongodb://127.0.0.1/mittyverse',
  'mongodb://127.0.0.1/?replicaSet=production',
  'mongodb://127.0.0.1,example.test/',
  'mongodb://localhost.example.test/',
  'mongodb://user:password@127.0.0.1/',
])('refuses restore destination %s', (uri) => {
  expect(() => localRestoreUri(uri)).toThrow();
});

it.each(['mongodb://127.0.0.1:27017', 'mongodb://localhost/', 'mongodb://[::1]:27017/'])(
  'accepts isolated loopback destination %s',
  (uri) => {
    expect(localRestoreUri(uri)).toBe(uri);
  },
);

it('prevents backups anywhere inside the repository', () => {
  const repository = path.resolve('example-repo');
  expect(() => outsideRepository(repository, repository)).toThrow();
  expect(() => outsideRepository(path.join(repository, 'private', 'backup'), repository)).toThrow();
  expect(() => outsideRepository(path.resolve('example-repo-backups'), repository)).not.toThrow();
});
