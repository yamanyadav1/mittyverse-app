# Security operations — 20 December 2026

## Verified engineering and live checks

- Live ADMIN/STUDENT acceptance: **19/19 checks passed** at 17:22:56 IST. Current-account login, own profiles, admin/staff restrictions, student fees and invite-code secrecy behaved as expected. Both test sessions logged out and their old tokens returned 401. Evidence contains no passwords, emails or tokens.
- Another 15 live negative checks verified 401/no-store across protected modules and invalid bearer input.
- API regression suite before the latest hardening: 153/153 passed with isolated MongoDB integration. The new demo-seed guard adds 14 checks: **167/167 tests across 22 files pass**, with API and script typechecks and lint passing. Both actual seed entrypoints reject an unsafe local live-database name before database operations.
- PR #7 merged as `5c6a4746dc8b33e22da293fd91d458509d4bf1f2` after API/mobile CI success. Owner local source fast-forward is included in the prepared completion command.
- New seed hardening: explicit development/test mode, ALLOW_DEMO_SEED=1, loopback-only URI and a disposable mittyverse_demo/test/development database are required. Atlas, remote hosts and the normal mittyverse database are refused. Demo passwords have no shared fallback and must meet the application's strong-password policy; output never prints them. See LOCAL-DEMO-SEED.md. No production seed was run.
- Assistant cache directories .serena/ and .impeccable/ are ignored to avoid accidental uploads. No native/mobile API change or new APK is required for this hardening.

## Credentials and provider protection

- The owner rotated the exposed current application DB password, updated Render and the ignored local URI, and completed a real database backup with that local configuration. Fresh deployment/database-backed read checks passed. The current user mittyverse_render_20261220 is readWrite only on mittyverse and scoped to Cluster0. No new secret was read back.
- GitHub, Atlas, Render and Expo MFA were inspected and enabled. Company Google two-step verification still requires an authenticated owner session. Recovery-code storage remains owner-controlled; no recovery codes were viewed/generated.
- Older Atlas users mittyverse and mittyversemakerspace_db_user remain present, including the old admin-level user. Current LMS/known local configuration no longer uses them. **Owner does not know whether another company tool still depends on them.** No deletion, password change or privilege reduction was applied blindly. Confirm consumers with the company before retiring that access.
- A targeted scan of 406 tracked files found only a private-key header literal used by the Firebase credential validator; no matching real Brevo/GitHub/AWS token or private-key payload was reported. This scan is not exhaustive.
- **Owner ADMIN rotation completed and evidence read back:** passwordChanged, previousSessionRejected, newLoginVerified, newTestSessionLoggedOut and passed are all true (20 Dec 2026, 17:45:49 IST). The existing admin was updated; old sessions were invalidated. No new password was printed or stored in the evidence.
- **Owner local secret protection completed:** four project secret/signing files were restricted and verified by the owner-run helper. The metadata-only result was independently read back (filesProtected=4, broadGroupsRemoved=true). Original ACLs are saved privately for rollback; no signing key contents or certificates were changed. Local source is clean at 5d44bac after the guarded fast-forward.
- Automatic approval review initially blocked the npm advisory metadata transmission. After the owner explicitly approved sending dependency names/versions (without code/account data/secrets), the official npm bulk advisory check completed: **697 unique runtime package names checked, zero advisory-package results returned**. This is a known-advisory check, not proof that dependencies have no weaknesses.

## Backup and source evidence

- Owner source sync completed from the old dirty checkout with a safety branch and saved originals, and subsequently fast-forwarded cleanly to 5d44bac including the seed guards. The sync helper now fast-forwards already-synced clean checkouts without resetting them to the older baseline.
- Full application DB backup: E:/mitty/backups/mongodb/mittyverse-MZRwfG/database.archive.gz. SHA-256 matches its manifest; sourceUnchangedDuringBackup=true. This is a logical dump, not a transactional/PITR snapshot.
- A byte-identical private copy was restored using MongoDB 8.0.40 and Database Tools 100.20.1 into a fresh random local DB on 127.0.0.1:27872. **All 27 collections, 30 documents, BSON digests and indexes matched.** TTL processing was disabled only in that isolated drill to retain expiring records. The server was stopped; restored files retained.
- Owner confirmed a fresh setup is expected: one admin and one student, with no classes, fees, projects or media. Empty GridFS structure was included; no media-byte recovery is claimed.
- Restore evidence was copied beside the original archive and independently read back. This archive predates the subsequent admin password reset: any future restore must reapply current credential/session revocation before reopening access. Refresh the one-off backup after security changes; automatic backups remain deferred.
- Atlas all-IP access remains removed; Render ranges and owner /32 entries are retained. The current owner added a six-hour /32 for the successful backup; temporary workstation entries expire automatically.
- Automatic backup/offsite work was explicitly deferred by the owner. Do not create schedules, buy storage or provision AWS as part of this task.

## Open security acceptance

1. Local secret ACL protection and ADMIN password/session reset are complete and verified.
2. Company Google MFA and private recovery-code storage verification.
3. Confirm other consumers of old Atlas users before retirement/rotation.
4. Fresh npm advisory check is complete with the owner's explicit approval; continue routine dependency monitoring.
5. Parent/mentor live flows when legitimate accounts exist; no such accounts exist in this fresh backup. Their isolated regressions pass.

These are verified targeted hardening and acceptance checks, not a claim of exhaustive security certification. No paid service, AWS provisioning, production reset, import or demo seed was performed.
