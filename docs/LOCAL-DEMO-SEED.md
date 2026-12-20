# Local demo data only

Demo seed scripts cannot run in production or against Atlas/remote MongoDB.
Both prisma/seed.ts and prisma/demo-data.ts check the target before their first
read/write. Use an explicitly disposable loopback database named mittyverse_demo,
mittyverse_test or mittyverse_development, NODE_ENV=development (or test), and
ALLOW_DEMO_SEED=1. Set DEMO_PASSWORD privately to a password meeting the same policy
as new application accounts. There is no built-in/shared fallback password, and
seed output does not print passwords.

Use an isolated local replica set and configure its URI in ignored local settings.
The normal application database name mittyverse and the integration database
mittyverse_migration_test are deliberately refused. Run the index setup for the
selected disposable database before seeding. Do not point these commands at live data.

Existing production accounts/passwords are not changed by this code release.
Existing weak/default account credentials require a separate owner-controlled reset,
with old sessions revoked and subsequent login checked.
