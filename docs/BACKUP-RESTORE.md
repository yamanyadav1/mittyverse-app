# MongoDB backup and isolated restore

## Current status — 20 December 2026

Backup/restore commands are implemented and their destination guards are unit-tested.
An actual current production archive and restored copy are **not verified**: MongoDB
Database Tools are absent and this agent shell cannot connect to Atlas. Do not confuse
the older PostgreSQL/media backups with a current full MongoDB backup.

## Create a private backup from the owner's Windows PowerShell

Install MongoDB Database Tools from the official MongoDB distribution and put
`mongodump` and `mongorestore` on PATH. Existing `apps/api/.env` supplies MONGODB_URI;
never put a connection URI in a command, screenshot, chat or Git.

```powershell
cd E:\mitty\app\mittyverse\apps\api
npm run db:backup -- E:\mitty\backups\mongodb
```

This creates a unique private directory outside Git containing `database.archive.gz`
and `manifest.json`. The dump includes all application collections, GridFS photo/video
files and chunks, pickup portraits, indexes and account data. The wrapper gives only
the current Windows account filesystem access to its backup directory. It supplies
the URI to mongodump through a temporary private configuration file, then removes it.
MongoDB tool output is suppressed because errors can include credentials.

The archive is compressed, **not encrypted**. Keep it on an encrypted, access-controlled
volume, and keep an encrypted off-device copy under company control. No offsite upload
or recurring backup job was configured in this session.

For a consistent backup, schedule a maintenance window and pause **all** writers:
API requests, notification workers and other database clients. This wrapper does not
stop services. It compares source document digests and indexes before and after the
dump and fails if changes are detected. This check is not a transactional snapshot;
use Atlas snapshots/PITR where available for backups during ongoing writes. Do not
claim recoverability until the isolated restore below passes.

## Verify an isolated restore

Run a local MongoDB compatible with the source major version/FCV, with enough free
disk space for the whole database. The restore command accepts only a loopback URI
without options, credentials or a database; Atlas/production destinations are refused.
It creates a fresh random `mittyverse_restore_*` database and never uses `--drop`.

```powershell
# Replace the path with backupDirectory printed by db:backup.
npm run db:verify-backup -- E:\mitty\backups\mongodb\mittyverse-EXAMPLE
```

Default local target is `mongodb://127.0.0.1:27017`. For another local port set
`MONGO_RESTORE_URI` to a loopback URI. The command checks the archive SHA-256, restores
only `mittyverse.*` into the random database, then compares every document digest,
record count and index with the manifest. A successful drill writes
`restore-verification.json`. TTL expiry can make comparisons fail; investigate failures,
do not ignore them. The restored database is retained for inspection, not deleted.

Before production use of any restore, plan a separate reviewed maintenance operation.
These commands never restore over the live database and never seed/reset/migrate it.

## Recovery and account security

- Keep existing signing keys and Firebase service-account originals in company-controlled
  secure storage separately from database archives. No credentials are copied by this tool.
- Owner must rotate the exposed Atlas password, update Render and ignored local .env
  securely, and verify API connectivity before retiring the old credential.
- Replace demo passwords through the existing admin account screen; store new values
  securely. Never post passwords in chat. Password reset revokes prior sessions.
- Owner must complete MFA enrollment and keep recovery codes for Google, GitHub,
  Render, Expo and Atlas. Authenticator entry is a manual step.
- Hosting migration to AWS is planned by the owner; no paid Render upgrade was made.

Official references:
- https://www.mongodb.com/docs/database-tools/mongodump/
- https://www.mongodb.com/docs/database-tools/mongorestore/
