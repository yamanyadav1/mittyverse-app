# Security operations — 20 December 2026

## Latest verified status — backup and local sync

- Owner executed the guarded source sync successfully. Local tracked source matched GitHub `0fbbd74`; only unrelated `.impeccable/` and `.serena/` remained untracked. Safety branch and originals were retained.
- Ignored local MongoDB configuration now parses with the current app username and expected database. The owner completed a real backup after adding an expiring /32 workstation allowlist entry; no all-IP rule was used.
- Application database archive: `E:/mitty/backups/mongodb/mittyverse-MZRwfG/database.archive.gz`. Its SHA-256 matches the manifest; sourceUnchangedDuringBackup is true. This is a logical dump, not a transactional/PITR snapshot.
- A byte-identical private local copy was restored with MongoDB **8.0.40** and Database Tools **100.20.1**, to a fresh random database on **127.0.0.1:27872**. All **27 collections, 30 documents, BSON digests and index definitions matched**. TTL processing was disabled only on that isolated server to preserve expiring records during comparison. The server was stopped afterward; private restored data was retained.
- User confirmed a fresh setup is expected. The archive contains one admin and one student; empty class/fees/project/media collections are expected. GridFS collection structure was verified, but there were no media files/chunks to exercise media-byte recovery.
- Restore proof is retained in the task workspace and was copied beside the original archive at `E:/mitty/backups/mongodb/mittyverse-MZRwfG/restore-verification.json` after its checksum guard passed. The co-located proof was independently read back.
- **Still pending:** working recurring backup schedule, retention and encrypted off-device copy; parent/mentor live authorized-role acceptance; company Google MFA/recovery-storage checks; review/retirement of older DB credentials. The six-hour workstation allowance is temporary and does not provide a durable unattended-backup network path.
- **Live ADMIN/STUDENT access acceptance completed:** 19/19 checks passed at 2026-12-20 11:52:56 UTC (17:22:56 IST). Evidence was read back from the owner's checker output file. Current-account login and own-profile reads succeeded; admin/staff boundaries, parent-only restrictions, student fees and admin-invite secrecy behaved as expected. Both test sessions logged out, and their old tokens returned 401. Passwords, emails and tokens were not stored in the evidence report. No parent/mentor accounts exist in this fresh backup, so those live flows remain pending; their isolated regressions are covered by the 153-test suite.

This current status supersedes earlier blocked-backup/local-sync observations below.

## Freshly verified

- Reviewed GitHub source revision: `4cb64b27fd73bc0bdad629cb653a1c52f9d0d0a7`.
- All 405 tracked source files compared against GitHub blob hashes. Eight local files are stale/missing: logger and login-rate-limit tests, pickup test, notification preferences and four documents. A complete matching source snapshot and guarded update bundle were prepared under the task workspace `work/source-sync`.
- `Sync-LocalSource.ps1 -CheckOnly` passed. Actual E: edits remain blocked by this session's write permissions. The owner-run script checks file hashes and staged work, saves originals and a safety branch, verifies the complete source tree, then aligns Git using a mixed reset and a fast-forward. It never hard-resets, cleans, deletes ignored settings or overwrites unexpected local edits.
- Fresh API suite: **153/153 tests passed across 21 files**, including database integration, on an isolated loopback MongoDB replica set and `mittyverse_migration_test`. No production database was seeded/reset or used by this suite.
- Live negative checks: 14 protected module routes and one invalid-bearer request returned **401** with no-store responses. Student, mentor and parent known-demo-password login attempts each returned 401. This does not establish whether those accounts exist or which passwords were rotated; no guesses/retries were attempted.
- Browser MFA inspection: GitHub authenticator/Mobile configured; Atlas Authenticator App and Email enrolled; Render TOTP enabled; Expo TOTP enabled. No authentication/recovery secret was generated or downloaded. Company Google MFA remains unverified because that browser session is signed out.
- Atlas unrestricted `0.0.0.0/0` remains absent. Two Render egress ranges, the retained owner /32 and a pre-existing expiring owner-workstation /32 are present. The expiring entry was not created or changed by this check.
- Render currently uses a newer cluster-scoped database user, `mittyverse_render_20261220`, with readWrite access only to `mittyverse`. The ignored local API configuration still uses the older limited app user. The old limited user and an admin-level DB user remain present; verify their consumers before retirement.

## Credential rotation follow-up

A browser accessibility response exposed the live application database credential during a masked-value inspection. The credential value is deliberately absent from this document, source files and logs written by these checks. The owner subsequently reported changing the Atlas password and saving the replacement Render MONGODB_URI. The resulting environment-triggered deployment of `8e57b6a` is Live, and a fresh database-backed GET /api/v1/signup-time-slots returned HTTP 200. No new secret was read back. Updating the ignored local configuration and independently confirming obsolete credential retirement remain pending. New-password entry/submission must be performed by the owner. Also review the older previously exposed credentials and retire or rotate obsolete access after verifying consumers. Do not change Firebase push or Android signing credentials as part of this operation.

GitHub warns that recovery codes have not been downloaded/printed recently. The owner should verify recovery storage privately; no codes were viewed here.

## Backup / restore status

The previous official MongoDB Database Tools ZIP was found in Downloads and extracted into the task workspace. mongodump 100.20.1 runs. Local read-only Atlas connectivity failed with network EACCES on all three replica hosts, and the guarded production backup command failed before producing a verified archive. This agent sandbox cannot open the required database connections; a current public HTTP egress check also differed from the pre-existing temporary owner IP entry. Do not weaken the allowlist to work around the sandbox restriction. **No successful current production backup, restore drill, recurring schedule, retention or offsite copy is claimed.** Keep TLS and the restricted allowlist enabled. Diagnose the exact owner-workstation network path and current credentials before retrying; do not add an all-IP rule.

An isolated test replica set was used only for regression tests. Passing its tests is not a production backup/restore drill. Match restore-server version/FCV to production before a real drill.

## Remaining acceptance

- Live application credential rotation is owner-reported with a successful fresh Render deployment and database read. Synchronize the ignored local configuration and review/retire older credentials.
- Current full MongoDB backup, verified isolated restore, protected storage and a working backup schedule/retention/offsite copy.
- Authorized student/parent/mentor/admin live acceptance using current owner-approved accounts. The old demo passwords were rejected, so only negative live access checks were completed.
- Company Google MFA verification and owner recovery-code storage.
- Execute the prepared source-sync script from the owner's normal PowerShell, then verify Git status and the current revision. Original E: files were preserved by this session.

No paid service or AWS change was made.
