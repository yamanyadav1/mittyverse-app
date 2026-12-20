# Security and notification release checklist

## OTP rollout record — 20 December 2026

This section supersedes older Firebase-link/setup-pending statements below.

- Branded six-digit OTP signup code is on main in `738cb81c5eb213e4b43826fe8e4321f98b693aaa`; its main GitHub CI run 89 completed successfully.
- The supplied rollout transcript reports the verified Brevo sender and Render secret configuration completed, branded inbox delivery checked, OTP accepted and reuse rejected. These live checks were reported from the earlier session, not repeated during this documentation update. Firebase FCM credentials remain in use for push.
- Owner supplied successful production Android runtime 1.2.0 OTA publication: group `024d8814-6fea-44bf-a6c6-d923044e891f`, Android update `01a29307-427d-7f71-972e-93a5e956f1fd`, message "OTP verification before onboarding".
- Account email/password → Verify email → six-digit code → Verify & continue → next onboarding step. OTP expiry: five minutes; resend cooldown: 60 seconds; five incorrect attempts. The email-bound onboarding proof is hashed, single-use and valid for 30 minutes.
- Full physical-phone signup, resend/expiry, changed-email handling and final account creation remain owner acceptance checks; OTA publication alone does not prove these passed.
- A fresh comparison found all 53 changed/new non-documentation project files in the local working tree already match main, including the logo asset. Local documentation is older and must not overwrite newer security evidence. The dirty local `38cf80c*` marker is not the current GitHub release commit.
- No paid service, production reset, seed or migration was performed for this Git update. AWS remains company-owned. Credential rotation/MFA, current full MongoDB backup with isolated restore and remaining device/role tests stay pending.


## Current status — 20 December 2026

- Android 1.2.0 is installed, existing signing key reused, and cleartext traffic disabled.
  User confirmed phone test push receipt. Class/video and parent scheduled push delivery
  still require separate device tests.
- Normal Firebase VERIFY_EMAIL is deployed in `d5af263`. Real company inbox delivery, Firebase verification, Continue and API confirmation passed. Spark remains selected; the documented verification quota is 1,000/day. Physical signup/account creation remains pending.
- See `EMAIL-PUSH-SETUP.md` and `PROJECT-HANDOVER.md` for current activation instructions
  and pending release checks; historical provider-setup items below are not all pending.

Implemented: production signup requires email verification even when credentials are missing;
5-minute OTP expiry, 60-second resend cooldown and five attempts; account/role checks on every
authenticated request; revocable logout tokens; old sessions invalidated on admin password reset;
private-project gallery filtering; restricted batch enrollment; upload type/byte validation and
image metadata removal; request/upload/link limits; secret redaction; patched dependency overrides.

## Historical provider setup (Firebase setup completed)

1. Follow `docs/EMAIL-PUSH-SETUP.md`. Without company DNS access, configure a verified
   Brevo company Gmail sender and set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `OTP_FROM_EMAIL`.
2. Alternatively use Resend with an owned, DNS-verified domain, `EMAIL_PROVIDER=resend`,
   `RESEND_API_KEY` and the matching `OTP_FROM_EMAIL`. Keep secrets out of chat/Git.
3. Check `/api/v1/auth/email-verification`: production must report `required: true` and
   `available: true`. Until ready, new registration is blocked; existing logins keep working.
4. Create a Firebase project, register Android package `com.mittyverse.app`, download
   `google-services.json`, and upload it to EAS production as file variable `GOOGLE_SERVICES_JSON`.
5. Configure the same project's FCM v1 service-account key in EAS Android credentials.
   Never put the service-account key in the app or Git. Build and install a new APK with
   a new app/runtime version. OTA cannot add Firebase configuration to an installed APK.
6. Verify student class/video notifications and parent session reminders with the app closed.
   Check notification permission and vibration on a physical phone. Use an always-running
   backend for timely session reminders; a sleeping free Render service cannot guarantee them.

Sources: [Resend domains](https://resend.com/docs/dashboard/domains/introduction),
[Expo FCM setup](https://docs.expo.dev/push-notifications/fcm-credentials/).

## Remaining release checks

- Replace known demo passwords before using those accounts with real student data.
- Enable MFA on GitHub, Render, Neon, email and Expo accounts; confirm backup/restore access.
- MongoDB protected media migration is complete; see `docs/PRIVATE-MEDIA.md`.
- Android 1.2.0 native cleartext networking is disabled; installed signer was verified.
- Normal Firebase verification email delivery is tested. Complete physical app signup and class/video/session push checks.
- Offline logout clears local credentials; server revocation requires connectivity.

This is a targeted engineering review and regression suite, not a guarantee of complete security
or a substitute for an independent production penetration test.

## Additional checks — 20 December 2026

- Targeted push, media, visibility and signup-slot suites: 17 passed, 4 database-dependent checks skipped. No production integration tests or data resets were run.
- Live health and verification policy: HTTP 200. Unauthenticated private-media and pickup endpoints: HTTP 401 as expected.
- Render Compute shows the lowest paid plan at $7/month (0.5 CPU, 512 MB RAM). Current service remains Free; no purchase or plan change was made. Blueprint currently pins `plan: free`; coordinate its change with an approved upgrade.
- Phone ADB discovery did not respond in the agent shell. Physical signup, gallery/video, attendance, fees and pickup checks remain unverified.
- Atlas password/demo-password rotation requires the owner to enter the new credentials securely. Do not send them in chat. MFA enrollment likewise requires the owner's authenticator and recovery-code storage.
- No mongodump/mongorestore executable was found. Current MongoDB backup/restore has not been verified; the older PostgreSQL/media snapshots do not establish a current full MongoDB backup.
## Security and backup work — 20 December 2026

- Added production HTTPS and rejection of explicitly insecure MongoDB TLS options. Oversized JSON bodies return 413 instead of 500.
- Project, profile, achievement and video web links accept HTTP(S) only, without embedded credentials. Mobile opening guards also protect existing saved links against script/file/device protocols.
- Added authentication/cache-policy regression coverage across 14 protected module paths. Existing authorization, session revocation, parent-child checks and private media code were reviewed; this is not a full independent security certification.
- Runtime dependency versions from both package locks checked against the npm bulk advisory endpoint: zero advisories returned. Direct npm audit in the shell failed DNS; the registry API check completed successfully through the network tool.
- API targeted regression: 97 passed, 4 integration checks skipped; after adding protected-route coverage, the changed app/link suites passed 38 tests. API lint/build/typechecks and mobile typecheck/lint passed; mobile retains nine existing warnings.
- Backup commands and isolated-restore guards implemented; see BACKUP-RESTORE.md. Actual backup execution stopped because mongodump is unavailable; the shell also cannot connect to Atlas. No current full backup or restore verification is claimed.
- Release source includes existing local hardening and Show Less changes plus an isolated pickup-access unit test. Fresh local suite: 118 passed, 13 integration checks skipped; API typecheck/lint/build passed. Deployment and runtime 1.2.0 production OTA remain separate checks. No new APK is required.
- Atlas/demo-password rotation and provider MFA remain owner-operated steps. Hosting is planned for AWS; no Render purchase made.

## Follow-up security review — 20 December 2026

- Owner confirmed Show More / Show Less works on the physical phone after Android runtime 1.2.0 OTA group `b8c2f254-d8ce-42d5-8f4f-1129024715c9`.
- Redact complete request queries, original URLs, Referer headers and redirect Location headers so verification codes and media tickets are not captured by HTTP logging. Regression test exercises real request/response logging with fake secrets.
- Login now has a normalized-email failure allowance shared across client IPs and role tabs, in addition to the existing IP limit. Ten failed attempts per 15 minutes are allowed; successful logins do not consume the account allowance. Counters remain process-local and reset on restart; use a shared store before running multiple API instances.
- Local API suite: 121 passed, 13 database integration checks skipped; typecheck/lint/build passed. PR and main CI then passed all 134 tests with isolated MongoDB integration enabled. Security commit `f49389c` is Live on Render; post-rollout health and required/available verifyEmail policy passed. This backend-only follow-up needs no further mobile OTA.
- Targeted pattern scan reviewed 385 tracked files and 1,065 local Git-history blobs. No matching GitHub tokens, AWS access keys or private-key material were found; a private-key header in the Firebase credential validation schema is a literal validator. This is not an exhaustive secret or penetration audit.
- Atlas connectivity is unavailable in this agent shell. Actual production archive, isolated restore, backup schedule/retention and off-device protection remain unverified. Do not run integration tests against production.
- Exposed Atlas/demo credentials still require owner-controlled rotation, secure deployment configuration and retirement of obsolete access. Provider MFA requires the owner's authenticator/recovery storage. The company will handle AWS hosting; no AWS provisioning, domain purchase or paid Render upgrade is assigned to this agent.


## Atlas network restriction applied — 20 December 2026

- Connected Atlas session verified for project `Project 0`, cluster `Cluster0` (Free, MongoDB 8.0.40).
- Added and waited for Active status on the Render service's currently advertised shared outbound ranges `74.220.50.0/24` and `74.220.58.0/24`. Removed the unrestricted `0.0.0.0/0` entry and verified it absent. The existing owner IP entry was retained. No database users, records or passwords were deleted or changed.
- After the change, production `GET /api/v1/signup-time-slots` returned the expected time-slot data. This route performs a Prisma database read; no fresh-process/cold-connection or authenticated live-role acceptance is claimed.
- These Render ranges are shared provider egress, not service-exclusive addresses. Database credentials and application authorization remain essential. Recheck egress addresses before the company's future hosting migration.
- MongoDB account Login and Security shows Email enrolled and warns MFA setup is incomplete. Authenticator/security-key enrollment is still pending and requires owner interaction. Database password rotation and review of the remaining admin-level DB user remain pending; verify actual deployed credentials before any retirement.
- Atlas managed backup UI requires a cluster upgrade. No paid upgrade was enabled. A local MongoDB 8.3 server executable was found, but dump/restore tools were not found in the checked locations. Official portable Database Tools 100.20.1 download was attempted; the browser environment disconnected and the download outcome is unconfirmed. No current production backup or isolated restore was completed.
- The local/browser execution environment then became unavailable. GitHub documentation was updated through the remaining connector. Project Tracker Page update is blocked: its connector still returns page_read_forbidden. Resume the existing signed-in browser environment before continuing; do not repeat password changes, purchases, or an uncertain download blindly.
