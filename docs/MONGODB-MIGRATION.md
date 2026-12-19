# MongoDB database migration

The API uses MongoDB Atlas through Prisma 6.19 (the supported MongoDB connector).
The mobile API, object IDs, account passwords, media URLs and Expo project are unchanged.
`MONGODB_URI` is the live database setting. PostgreSQL is only needed by the backup tool
and remains available for rollback; its schema and SQL migrations are archived in `prisma/`.

## Data and concurrency

- Existing IDs remain strings. ParentLink and TaskCompletion gain deterministic Mongo IDs,
  with their original compound uniqueness retained.
- Optional values are normalized to explicit nulls, including nested creates, so existing
  filters keep their SQL meaning. Nullable unique keys use partial indexes.
- The pickup transaction guard writes the family's revision and retries Mongo write conflicts.
  Unique child/day indexes still prevent duplicate handover.
- MongoDB transactions require a replica set (Atlas includes this).
- Photos and videos stay in their existing media storage. MongoDB contains URLs and metadata,
  plus the small private pickup portraits already stored in the application's database.

## Migration procedure

1. Verify the destination connection, use a separate test database, and run integration tests.
2. Pause the old API while taking the final consistent source snapshot.
3. Set source `DATABASE_URL` only for `npm run db:export-postgres -- /private/backup.json`.
   It reads without modifying PostgreSQL. Keep backups outside Git.
4. Set destination `MONGODB_URI`, then run `npm run db:import-mongo -- /private/backup.json`.
   Import is atomic and refuses non-empty destination collections.
5. Run `npm run db:verify-mongo -- /private/backup.json`. It compares every record, including
   dates, password hashes and relationships, without printing their contents.
6. Set Render's MONGODB_URI, deploy this version, resume the API, and test all role logins.

Collections and indexes are initialized non-destructively by `npm run db:deploy` on startup.
Do not use Prisma SQL migrations or `db push` for this MongoDB schema: plain nullable unique
indexes would incorrectly prohibit multiple empty parent codes or cancelled pickup requests.

## Rollback

Before reopening writes, an unsuccessful cutover can roll back to Git commit `b416137`
and the original PostgreSQL DATABASE_URL from the secure local environment. During cutover,
the Render DATABASE_URL is disabled so accidentally resuming an old container cannot
write to the old database. Restore the original URI when rolling back. After reopening writes, copy/reconcile any new
MongoDB records before rollback; the old PostgreSQL database will no longer be current.
Never delete the source database or snapshots as part of a deployment.

The database password shared in chat should be rotated in Atlas, then updated in the
ignored local environment files and Render. No connection credentials belong in source control.

## Verified cutover result — 19 December 2026

- Live database: `mittyverse` on the supplied Atlas cluster.
- Imported and compared all 325 source records across 25 collections before reopening writes.
- Preserved 24 accounts and their password hashes, original string IDs, class dates,
  attendance, fees, projects, gallery records, family links and task completions.
- 46 tests passed against an isolated Atlas test database, including pickup races and security.
- Live student, parent and mentor login/data access and logout revocation verified after deployment.
- API lint, both TypeScript checks, production build and production dependency audit passed.
- Final PostgreSQL snapshot: `E:/mitty/backups/mongodb-migration-20261219/postgres-final.json`.
  SHA-256: `390c616812ccc55ede4d439976bc0479cbaae44719058d7acbdf096c834ce12f`.
- Source PostgreSQL remains intact. Temporary preview/test records were cleared after verification;
  empty test collections may remain because the supplied user cannot drop databases.
- The API address and mobile contract are unchanged; an APK/OTA update is unnecessary.
