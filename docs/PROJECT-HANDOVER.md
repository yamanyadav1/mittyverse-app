# Mittyverse LMS — complete project handover

## OTP rollout record — 20 December 2026

This section supersedes older Firebase-link/setup-pending statements below.

- Branded six-digit OTP signup code is on main in `738cb81c5eb213e4b43826fe8e4321f98b693aaa`; its main GitHub CI run 89 completed successfully.
- The supplied rollout transcript reports the verified Brevo sender and Render secret configuration completed, branded inbox delivery checked, OTP accepted and reuse rejected. These live checks were reported from the earlier session, not repeated during this documentation update. Firebase FCM credentials remain in use for push.
- Owner supplied successful production Android runtime 1.2.0 OTA publication: group `024d8814-6fea-44bf-a6c6-d923044e891f`, Android update `01a29307-427d-7f71-972e-93a5e956f1fd`, message "OTP verification before onboarding".
- Account email/password → Verify email → six-digit code → Verify & continue → next onboarding step. OTP expiry: five minutes; resend cooldown: 60 seconds; five incorrect attempts. The email-bound onboarding proof is hashed, single-use and valid for 30 minutes.
- Full physical-phone signup, resend/expiry, changed-email handling and final account creation remain owner acceptance checks; OTA publication alone does not prove these passed.
- A fresh comparison found all 53 changed/new non-documentation project files in the local working tree already match main, including the logo asset. Local documentation is older and must not overwrite newer security evidence. The dirty local `38cf80c*` marker is not the current GitHub release commit.
- No paid service, production reset, seed or migration was performed for this Git update. AWS remains company-owned. Credential rotation/MFA, current full MongoDB backup with isolated restore and remaining device/role tests stay pending.


This document summarizes the conversation and verified project state as of 19 December 2026.
It contains no passwords, API keys or database connection credentials.

## Update — 20 December 2026

- User selected normal Firebase verification to stay on free Spark with the documented
  1,000 address-verification emails/day quota. Commit `d5af263` is pushed/deployed; existing-key reuse on Render was approved and configured. Real company inbox receipt, Firebase verification, Continue and API confirmation passed.
  Existing MongoDB logins, role-specific passwords and app UI remain compatible; no
  new APK/OTA or database migration is required for the replacement.
- Firebase rejects custom action URL updates (`EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`).
  The replacement therefore keeps Firebase's default verification widget and Continue
  URL, with an independent hashed email-only secret plus verified-mailbox lookup.
  That secret is never returned to the app. The app must also supply its own separate
  proof; an existing Firebase verified flag cannot authorize signup by itself.

- Android 1.2.0 Firebase APK built from pushed commit `981c3e1`; the user installed it
  and confirmed receipt of the phone test push. Installed signing certificate matched
  the existing keystore. Native cleartext traffic is disabled. Class/video and parent
  scheduled notifications still need separate live tests.
- A Firebase passwordless email-link signup verification flow is deployed in `cf60adc`,
  with proof consumption atomic with MongoDB account creation. Existing logins/data are
  preserved. This needs no new native module or database migration.
- Firebase Auth/email-link provider, authorized domain and Render environment are configured.
  User pushed `cf60adc` and published Android 1.2.0 OTA group
  `3c4b31ea-04a5-4ebb-9585-892273da6ed3`. The API policy reports available/required with
  method `firebase_link`. A real company Gmail Inbox receipt and browser **Email verified**
  confirmation passed. No LMS test account was created. Physical app signup completion
  still needs checking. Spark email-link quota is only 5/day; no billing upgrade was made.
  See `docs/EMAIL-PUSH-SETUP.md` for the exact checks and deployment IDs.
- The current agent's shell cannot resolve network hosts or write the Git index. The user
  handled push/OTA; these latest live-verification documentation edits are local only.

### Remaining validation/release work

- Complete physical normal-verification signup tests, including parent/student and parent-created
  child signup from the physical app, resend/expiry, and successful account creation.
- Test real class/video delivery to students and the parent 15-minute/end alerts with
  the app backgrounded/closed. Only phone self-test push has been confirmed.
- Keep the backend always running for timely reminders; current Render Free may sleep.
  No paid hosting/billing change has been authorized or made.
- Physical-device smoke tests for gallery/video access/refresh, pickup approval and
  handover, attendance and fees are still needed; these features are implemented,
  not claims of missing code.
- Release operations remain: rotate the previously exposed Atlas password, replace
  demo credentials, verify MFA and backup/restore, and check privacy/account deletion.
- AWS migration and Play Store launch remain outside the current scope.

## 1. Current state — read first

- The live application database is **MongoDB Atlas**, database `mittyverse`.
- The earlier Neon/PostgreSQL database is retained only as a historical source/rollback backup.
- MongoDB migration is complete. Do not restart the migration or import into the populated live database.
- The API is online at `https://mittyverse-api.onrender.com/api/v1` on Render.
- Existing student, parent and mentor logins and data access were tested after cutover.
- New production signup requires Firebase email-link verification. Delivery and browser confirmation are verified; physical app signup completion remains pending.
- Firebase Android 1.2.0 is installed and the user confirmed test push receipt. Class/video and parent scheduled notifications remain separate unverified flows.
- Photo/video uploads now use MongoDB GridFS with protected delivery; pickup portraits remain in restricted MongoDB records. See `docs/PRIVATE-MEDIA.md` for migration and old public-link cleanup.
- There is no claim that the app is completely secure. Demo credentials, provider setup and real-device checks remain release work.

## 2. Locations and infrastructure

| Item | Location / identifier |
|---|---|
| Authoritative repository | `E:/mitty/app/mittyverse` |
| Frontend | `apps/mobile` |
| Backend | `apps/api` |
| GitHub | `https://github.com/yamanyadav1/mittyverse-app` |
| Main branch | `main` |
| Current code at handover | `23d0402` before this handover-document commit |
| MongoDB implementation commit | `dce6244` |
| CI/rollback documentation commit | `12c9a02` |
| Last pre-MongoDB security commit | `b416137` |
| Render service | `mittyverse-api` |
| Render service ID | `srv-dc3hqjk0916s738r3m90` |
| Render dashboard | `https://dashboard.render.com/web/srv-dc3hqjk0916s738r3m90/deploys` |
| Expo owner/project | `mittyverse-1/mittyverse` |
| EAS project ID | `ec92c14e-501e-4dba-86b6-118ac98e460b` |
| Android package / iOS bundle ID | `com.mittyverse.app` |
| Current source app/runtime version | `1.1.0`, runtime policy `appVersion` |
| OTA branch/channel | `production` |
| Historical APK | `E:/mitty/Mittyverse.apk`; inspect its runtime/date before calling it current |
| Historical short-path build copy | `E:/mv`; not the authoritative source |
| Historical Android SDK location | `E:/Android` |

The original Claude handoff mentioned a ZIP at `/mnt/project-files/mittyverse-app/mittyverse.zip`.
That is historical context, not a verified current Windows workspace artifact.

## 3. Stack and design

- React Native / Expo SDK 58, TypeScript, Expo Router, React Query and Zustand.
- Android, iOS, tablet and web targets. Physical testing has primarily concerned Android.
- Express 5 / Node / TypeScript ESM backend with Prisma **6.19.3** and MongoDB driver **7.10.1+**.
- Prisma was changed from version 7 to the stable version 6 MongoDB connector deliberately. Do not blindly upgrade it to 7.
- Purple/white branding, real Mittyverse logo assets, Merriweather and Plus Jakarta Sans fonts.
- Mobile API address and route contract stayed the same during the MongoDB migration; migration required no APK or OTA change.

## 4. Product flows and requirements established in this chat

### Authentication and registration

- Student, Mentor and Parent login flows; ADMIN uses the staff/admin experience.
- Login layout was cleaned up, logo positioned at the top, redundant LMS label and visible server settings removed.
- Production/staging use the configured HTTPS API rather than an old saved laptop override.
- Student self-signup is allowed from the **18th birthday**, not only after turning 19.
- Under-18 children join through a parent-created child profile. DOB must be a real, plausible calendar date.
- The adult student signup flow must not allow under-18 users to enter/use student self-registration credentials.
- Student signup includes account/about/interests/class format/private mentor notes/preferred timing information.
- The mentor-signup promotion was removed from student account creation. Mentor signup still uses an invite code on the backend; this is separate from retired pickup codes.
- Preferred signup time slots are editable by mentor/admin in settings.
- New students must not inherit demo attendance, projects or old classes.
- Latest security changes leave new students unassigned to a batch. Mentor/admin assigns the batch; clients cannot choose an arbitrary batch during public signup.
- Personal email addresses are allowed. “Official email” was clarified to mean mailbox verification, not a Mittyverse-only domain restriction.

### Student, parent, mentor and admin app

- Student Home, Attendance, Gallery, Profile and More areas.
- Home has current/today's class content and recent classes. Duplicate lower video cards were removed where the upper current-class card already represented the session.
- The large greeting/“Let's Build Something Great” blocks were removed for a cleaner experience across roles.
- Empty/new-account home includes first-session guidance, complete-profile entry and Explore Topics.
- Explore Topics uses topic image cards, initially 3–4 topics with Show more. Arduino, drone, FTC and related makerspace topics provide notes, not topic videos.
- Relevant topic notes are associated with class details.
- User wanted the earlier class-detail presentation preserved/restored.
- Attendance supports calendar/status display, staff marking, Mark all present and holidays.
- Profiles include cover/avatar, headline, About, skills, projects with PUBLIC/MENTORS/PRIVATE visibility, classes, mentors and gallery.
- Public profile PDF must include only public project content and never fees/private notes.
- Staff manage class posts/videos, attendance, fees and student batches. Parents view linked children and their applicable information.
- Not every historical UI request was independently rechecked on a physical phone in this session; inspect current code before claiming device-perfect behavior.

## 5. Pickup cards — latest implemented behavior

- Entry is through More/Pickup card or the staff pickup desk, not a duplicated Home shortcut.
- Parents have a wallet of reusable school-style child/cardholder IDs.
- Multiple cards are supported, e.g. mother, father, brother and sister.
- Each card shows the child's photo/details and cardholder photo/name/relationship.
- Create pass creates another independent card; it must not edit/overwrite the previously selected card.
- Existing cards can edit name, relationship, child portrait and cardholder portrait.
- The original primary parent card is also editable and revocable.
- Every card can be revoked, including the last remaining card. Revocation is not unlinking/deleting the parent-child account relationship.
- Card numbers are hidden from the interface; internal identifiers still exist for data integrity.
- Share-card/clipboard functionality was removed at the user's request.
- Photos have a custom in-app crop preview: drag, zoom in/out, reset, Use photo and Cancel.
- Native picker editing is disabled for this pickup portrait flow. Use photo stages the crop; Save changes uploads it. Cancelling a crop or edit preserves existing data.
- The server validates/applies crop coordinates, rotates/resizes portraits and strips metadata.
- Staff see/search all students by name. Select a student, add the pickup person's photo/name/relation, then request parent approval.
- There is no family ID entry or one-time pickup-code step in the current staff workflow.
- Parent explicitly approves the exact visitor request. Staff confirm identity and handover only after approval.
- Parent can reject a request or withdraw an approval. The server protects against duplicate requests and double handover.
- Completed/rejected/withdrawn history retains person photo/name/relation and request/approval/rejection/withdrawal/pickup timestamps under the retention rules (history details retained for 30 days).
- Requests expire at midnight India time. Legacy pickup-code endpoints return 410 rather than allowing old APKs to bypass the new flow.
- Relevant implementation: `pickup-card.tsx`, `IdentityCard.tsx`, `FamilyPass.tsx`, `PhotoCropper.tsx`, `PickupHistory.tsx`, `PickupDesk.tsx` and `apps/api/src/modules/pickups/`.

## 6. Email OTP — code done, provider setup pending

- User confirmed there is currently no ready email sender/provider setup.
- Code uses Resend with `RESEND_API_KEY` and `OTP_FROM_EMAIL` on Render only.
- Resend requires an owned, verified sending domain. Recipients may use personal Gmail or other mailboxes.
- Six-digit signup OTP; expires after 10 minutes; 60-second resend cooldown; five wrong attempts.
- Only a hash is stored. Successful code consumption and account creation are transactional.
- Production cannot skip verification just because credentials are absent.
- Latest verified policy: `/auth/email-verification` returns `required: true`, `available: false`.
- Therefore new production accounts are intentionally blocked until provider setup is complete. Existing logins continue working.
- Frontend shows a verification/setup message rather than silently creating an unverified account.
- Real delivery, resend, expiry and student/parent account creation still need inbox testing after setup.
- Main code: `modules/auth/email-otp.ts`, its tests, auth routes/service, and mobile `SignupEmailVerification.tsx`.

## 7. Push notifications — do not call this live yet

- User confirmed there is no ready Firebase project/configuration.
- Backend queues notifications for new classes/videos and parent session alerts: 15 minutes before ending and at session end.
- Parent messages contain the session title, time range and remaining/end status.
- Android parent alert channel has higher importance and a longer vibration pattern. The OS, user settings, DND and phone manufacturer can override vibration/display.
- Worker runs every 30 seconds while the API is awake; it handles tickets/receipts, retries credential/transient errors and removes unregistered devices.
- Phone registration, logout cleanup, permission/status UI and opening Notifications on notification taps exist in the current native-capable source.
- Required setup: Firebase project → Android `com.mittyverse.app` → EAS file variable `GOOGLE_SERVICES_JSON` → same-project FCM v1 service-account key in EAS credentials.
- Never bundle or commit the service-account private key. Optional Expo enhanced push security uses `EXPO_PUSH_ACCESS_TOKEN` on Render.
- A new APK and new app/runtime version are required for Firebase/native configuration. OTA cannot add this to an old APK. Current source is 1.1.0; bump appropriately for the new native build.
- Test closed-app/background delivery on the physical Redmi and both student/parent accounts.
- iOS push/build remains separate pending Apple developer/APNs setup.
- Reliable scheduled reminders need an always-running backend; Render free sleep can delay or expire alerts.

## 8. Security work completed and limits

- Every authenticated request verifies the account still exists, its current role and session version, and token revocation.
- Explicit JWT algorithm/claim validation; unique token identifiers; bcrypt password hashing.
- New/reset passwords require at least 10 characters and respect bcrypt's 72 UTF-8-byte input limit. Existing login passwords were not mass-changed.
- Online logout revokes the exact token; admin password reset invalidates older sessions and clears push devices.
- Parent child-header access is checked against the actual link and restricted to reads.
- Private-project photos no longer leak via gallery/profile API queries. Unrelated viewers do not receive profile email addresses through that profile path.
- Public signup cannot assign itself an arbitrary class batch; fresh unassigned students have no class feed until assignment.
- Auth/OTP/link/upload/general request limits, cache-control and secret/log redaction were added/strengthened.
- Upload MIME allow-list, file-byte validation, safe file names, image re-encoding/metadata stripping and size/pixel limits.
- API and mobile production dependency audits reported zero known vulnerabilities at their last checks. API was checked again after migration.
- These are targeted fixes/regression tests, not an independent comprehensive penetration-test certification.
- Still pending: rotate the MongoDB password exposed in chat; replace known demo passwords; provider MFA; backup/restore checks; private media delivery/migration; native cleartext networking disabled in the next APK.
- Existing Cloudinary/local media URLs can still function as public bearer links. API filtering does not revoke an already copied URL.
- Offline logout clears local credentials; server revocation needs connectivity.

## 9. MongoDB migration details — already complete

- Supplied Atlas cluster was initially empty. Connection verified.
- Laptop SRV lookup failed, but public DNS confirmed the cluster. An equivalent TLS replica-set URI worked locally; Render's SRV URI works live. TLS was not disabled.
- Root `.env.local` stores the original settings; local `apps/api/.env` uses the equivalent direct replica-set URI for the laptop's DNS behavior. Both are ignored by Git. Do not print their contents.
- Converted application schema, removed PostgreSQL adapter use, changed seed/admin utilities and added index/import/export/verification scripts.
- Application Prisma is pinned to 6.19.3, MongoDB driver to patched 7.10.1+, with compatible patched transitive overrides.
- Original IDs/password hashes remain. ParentLink and TaskCompletion gained deterministic Mongo IDs while retaining compound uniqueness.
- New writes normalize nullable values, including nested relation creates, to preserve existing query semantics.
- Nullable unique fields use partial indexes; otherwise empty parent codes/cancelled pickup keys would collide.
- Pickup SQL row lock was replaced by a transactional family revision write plus write-conflict retries. Child/day uniqueness remains enforced.
- MongoDB requires a replica set; Atlas provides it. Local Docker and CI now use a replica set.
- Build copies Prisma's native query-engine artifact into the production output.
- 25 collections / 325 records were imported atomically and compared record-by-record before reopening writes. This is a cutover count, not a permanent live count.
- Cutover included 24 accounts, 12 lessons, 64 attendance records, 16 fees, 17 gallery records, 11 projects, 4 parent links, 129 task completions and the other model records.
- API was suspended for the final source snapshot. Render's old DATABASE_URL was disabled to stop an accidentally resumed old container writing to PostgreSQL.
- Live MongoDB deployment succeeded. Existing student, parent and mentor login/data access and token revocation were verified.
- Temporary preview/test records were cleared. Empty `mittyverse_migration_test` / `mittyverse_migration_preview` collections may remain: the supplied DB user cannot drop databases. They are not the live database.
- Source PostgreSQL was not deleted or modified by the export.

### Backup and rollback

- Final snapshot: `E:/mitty/backups/mongodb-migration-20261219/postgres-final.json`.
- Preview snapshot: same folder, `postgres-preview.json`.
- Final SHA-256: `390c616812ccc55ede4d439976bc0479cbaae44719058d7acbdf096c834ce12f`.
- Temporary work directory: `C:/Users/yaman/AppData/Local/Temp/mitty-mongo-migration`.
- PostgreSQL schema archive: `apps/api/prisma/postgres.schema.prisma`; original SQL migrations retained.
- Rollback code baseline is `b416137`, with the original PostgreSQL URI restored from secure local settings.
- Since MongoDB writes have reopened, reconcile new MongoDB records before any rollback. The old PostgreSQL data is no longer current.
- Do not run import against populated live collections, `prisma migrate deploy`, `prisma db push`, or demo seeding against production.

## 10. Updates/builds

- Both installed Android runtimes 1.0.0 and 1.1.0 have been supported with separate production OTAs.
- Latest security OTA for 1.1.0: `b985c0ba-ae22-44a0-ae00-692d1c6e9019`.
- Latest security OTA for 1.0.0: `e56e072b-5c4e-4d05-ae19-19837e9e9afe`.
- MongoDB migration changed only backend persistence and needed no further OTA/APK.
- Legacy mobile checkout was used at `C:/Users/yaman/AppData/Local/Temp/mitty-pickup-pgtest/legacy/apps/mobile`.
- Never copy new push/native imports blindly into the old 1.0.0 checkout; it lacks the notifications native module.
- Normal OTA command: `npx eas-cli@latest update --channel production --environment production --platform android --message "..."`.
- Use EAS production environment values for the official HTTPS backend. Confirm installed runtime before publishing.
- After Firebase setup, use a newly versioned native APK and the existing Android signing key/package so it upgrades the installed app.

## 11. Testing and developer commands

Last completed MongoDB integration run: 46 tests passed; API lint, typecheck, scripts typecheck, build and production audit passed.
Live role login/read and logout-revocation checks also passed after deployment. Physical crop/touch, real inbox OTP and real push delivery remain separate checks.

From `apps/api`:

```text
npm ci
npm run db:generate
npm run db:deploy
npm run typecheck
npm run typecheck:scripts
npm run lint
npm test
npm run build
npm audit --omit=dev
```

`db:deploy` initializes MongoDB indexes non-destructively, not SQL migrations.
To include integration tests, use `MONGO_TEST_DB=1` and a dedicated URI whose database name is exactly `mittyverse_migration_test`.
Do not target production with integration tests. The old PICKUP_TEST_DB/PostgreSQL workflow is obsolete.

From `apps/mobile`: `npm run typecheck`, `npm run lint`, then the appropriate Expo platform export/build.
There were existing unrelated mobile lint warnings; checks had zero errors. Do not claim a warning-free tree.

## 12. Ownership/company handover discussion

- User wants services moved from personal ownership to Mittyverse company accounts eventually. This transfer has NOT been carried out in this conversation.
- GitHub repository and Expo project ownership can be transferred using their provider workflows.
- Neon project transfer was discussed before MongoDB migration; Neon is now historical source/backup.
- Render generally requires company access to the existing workspace or recreating the service in a company workspace; verify current provider options before execution.
- Preserve Android signing keys, EAS project/update identity, environment secrets, media assets and database data during any transfer.
- Firebase/email provider accounts should be set up under company control from the start.
- Other company GitHub repositories were visible in browser tabs, but no deployment link to them was verified. Do not silently switch to a different repository.

## 13. Next GPT's priority order

1. Read this file, `docs/SECURITY-RELEASE.md`, `docs/MONGODB-MIGRATION.md`, applicable AGENTS.md, and `C:/Users/yaman/.codex/RTK.md` if present. Inspect git status and current live health.
2. Do NOT redo the MongoDB migration, restore PostgreSQL, seed demos, or claim that OTP/push are already live.
3. Have the user rotate the exposed Atlas DB password; update Render and both ignored local connection configurations securely. Never ask for a new secret in chat.
4. Complete verified email sender/domain setup, set Render secrets, and test real signup OTP for student and parent. Keep verification fail-closed.
5. Complete company-owned Firebase/FCM setup and EAS configuration; disable native cleartext traffic, bump native/runtime version, build/install a new APK.
6. Verify closed-app class/video notifications and parent 15-minute/end alerts with correct class times on a real phone.
7. Upgrade backend hosting for reliable reminders when the user authorizes spending. Do not purchase subscriptions automatically.
8. Implement protected media delivery and migrate existing confidential files/URLs. Add relevant access tests.
9. Replace demo passwords through authorized admin flows; verify MFA, database backups/restores, role access, privacy/account deletion and store release requirements.
10. Then perform the company account transfers and Play Store production release if requested.

User preferences: communicate in concise Hinglish, act on authorized work rather than repeatedly asking permission, preserve existing data, test material changes, push code to the correct GitHub repo and publish compatible app updates when needed. Clearly separate verified completion from provider/account/physical-device blockers.

Current unrelated untracked directories observed: `.impeccable/` and `.serena/`. Do not delete, edit or commit them as part of this work.

## Private media deployment

MongoDB GridFS and permission-checked media delivery were deployed on 19 December 2026.
All 7 Cloudinary files were migrated and verified; backups are outside Git. With explicit user approval, the 7 originals were deleted and their public URLs now return HTTP 404.
See `docs/PRIVATE-MEDIA.md` for the exact access rules, OTA IDs, backup path and cleanup status.

## Email OTP and Android push configuration

Brevo OTP support is now available for a verified company Gmail sender while DNS access
is unavailable; Resend remains supported for a verified owned domain. OTP expiry is
5 minutes. Parent session alerts include the linked child's name; phone settings have
a self-test button. See `docs/EMAIL-PUSH-SETUP.md` for setup, validation and exact live status.
Provider credentials and the new Firebase-configured APK are still pending.

## Latest live status — 20 December 2026

- `d5af263` deployed: normal Firebase VERIFY_EMAIL mode active on Spark (documented 1,000/day project quota; no billing upgrade).
- Company inbox delivery, Firebase verification, Continue and Mittyverse email confirmation passed live. Existing app/runtime 1.2.0 is compatible; no new APK/OTA required.
- Existing service-account key reused as a Render Secret File with user approval; no duplicate key created.
- Physical app full signup and parent-created-child signup remain pending. No production LMS test account was created.
- APK 1.2.0 installed; user confirmed phone test notification received. Class/video student and parent timed alerts still need physical tests. Render Free sleep remains a scheduling limitation.
- Earlier pending/setup sections are historical; use this status and EMAIL-PUSH-SETUP.md for current email/push state. Private GridFS migration is complete. GitHub remains yamanyadav1/mittyverse-app; AWS/store launch remain outside scope.
## Home, security and backup release — 20 December 2026

Home Recent Classes now offers Show less after expansion, returning to the initial four classes. HTTP(S)-only user web links are validated in the API and guarded when opened by the app. Production transport checks and request-size error handling were tightened. Protected-module authentication regression checks were expanded. Runtime dependency advisory check returned no advisories.

Backup/restore tooling is in `apps/api/scripts/mongo-backup.ts`; runbook is `docs/BACKUP-RESTORE.md`. No actual full MongoDB archive/restore was completed because the agent lacks Database Tools and Atlas connectivity. Owner credential/MFA steps remain manual. Hosting is planned for AWS; no paid Render change was made. Mobile changes are compatible with runtime 1.2.0 and need a new production OTA after push. Pickup unit access checks now mock account/session reads, verifying unknown-user 401 and valid-student 403 without a database. Fresh isolated local suite: 118 passed, 13 integration checks skipped; API typecheck, scripts typecheck, lint and build passed. GitHub code access is restored. Source E: remains read-only in this session; preserve its uncommitted work. Deployment/OTA and real-device acceptance must be recorded separately.