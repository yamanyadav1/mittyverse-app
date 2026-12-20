# Company email OTP and Android push setup

The integration code is ready for configuration. Live email delivery and real-phone
push are not complete until these external accounts/credentials are configured and tested.
Use company-controlled accounts. Never paste API keys or private-key JSON into chat/Git.

## Normal verification emails — live, 20 December 2026

Commit `d5af263` is pushed and deployed. Production uses normal Firebase address verification. No Blaze upgrade was made.

The new mode sends Firebase **VERIFY_EMAIL**, not EMAIL_SIGNIN. Firebase documents a
Spark quota of **1,000 address-verification emails/day per project**, including resends
and subject to abuse controls. The LMS still uses MongoDB and email/password login.
Parent and student accounts sharing an email keep their independent LMS passwords.

Activation, in order:

1. Push/deploy this API change with the current environment unchanged. The default
   `FIREBASE_EMAIL_MODE=signin` preserves the old deployment until configuration is ready.
2. Obtain explicit approval before copying the existing Firebase service-account private
   key to Render. This gives the Render backend Firebase Auth access. Reuse the existing
   company key already used for FCM; do not generate a duplicate or commit a private key.
3. Save that existing JSON as Render Secret File `firebase-verification.json`. Set
   `FIREBASE_SERVICE_ACCOUNT_FILE=/etc/secrets/firebase-verification.json` and
   `FIREBASE_PROJECT_ID=mittyverse-lms`. Preserve `FIREBASE_WEB_API_KEY` and HTTPS
   `PUBLIC_BASE_URL`. No service-account credential belongs in Expo/mobile config.
4. Enable Firebase's Email/Password provider so the normal address-verification template
   is available. The backend creates/reuses a mailbox identity without copying LMS
   passwords. It does not set `emailVerified=true`, reset passwords or re-enable users.
5. Keep the default Firebase action URL. This project rejects custom-template URL
   updates with `EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`; do not repeatedly try to change it.
   The default Firebase page verifies the address, then **Continue** opens this API's
   confirmation form. Enter the signup email and confirm, then return to the app.
6. Set `EMAIL_PROVIDER=firebase` and `FIREBASE_EMAIL_MODE=verification`, then Save and
   deploy. Policy must show available/required true, method `firebase_link`, and
   `emailAction: verifyEmail`. Missing/wrong-project credentials fail closed; no automatic
   fallback to the five/day sign-in service is allowed in verification mode.
7. Test a real received verification email, browser form confirmation and physical app
   signup. The current 1.2.0 app/OTA already understands the same link/proof interface;
   this backend-only switch needs no APK or additional OTA.

Server-only implementation uses Google's documented REST OAuth/custom-token flow and
the existing JWT library. It creates or reuses the Firebase mailbox identity, exchanges
a short-lived custom token only on the backend, then asks Firebase to send VERIFY_EMAIL.
Neither custom tokens nor Firebase ID/refresh tokens are returned to the app. Firebase's
default page validates its emailed one-time action code. The API then requires BOTH
the fresh email-only secret in Continue's URL and a current verified-mailbox result
from authenticated Firebase lookup. The email-only secret is hashed in the database
and never returned to the requesting app; the app receives a separate random proof.
An already-verified Firebase flag alone can never authorize signup. The matching app
proof is consumed with account creation; resends invalidate old secrets and mode-specific
proofs prevent replay across the old/new flows. No schema/index migration or seed is needed.

User explicitly approved reusing the existing service-account key on Render. Secret File
`firebase-verification.json` was saved without creating another key; temporary UI key
values were cleared. The file path, project and `FIREBASE_EMAIL_MODE=verification` values
were saved and applied by the successful d5af263 deployment. The existing credential's Google
OAuth exchange and authenticated Firebase config read were verified. Template URL
updates were rejected; the original Firebase hosted callback remains unchanged.

Live verification passed on 20 December 2026 after deploying `d5af263`: policy reports required/available true and `emailAction: verifyEmail`. A real VERIFY_EMAIL message arrived in company Gmail. Firebase verification, Continue and the Mittyverse confirmation form all succeeded. 37 auth tests and API typecheck/lint/build passed before push. Physical app signup/account creation and parent-created-child signup remain unverified; no quota load test was run. The older EMAIL_SIGNIN inbox test below is historical.

## Historical Firebase passwordless flow — replaced by normal verification

Firebase passwordless email links can verify signup mailboxes without a separate email
sender, copying LMS passwords, or migrating existing MongoDB accounts. Select this
instead of the Brevo/Resend OTP providers below. Firebase sends a link, not a six-digit
code. The originating app keeps the signup form open; after browser confirmation the
user returns and taps **I've verified — create account**. An app restart requires a
new link. Existing logins, roles and passwords continue using the LMS backend.

Setup on the company `mittyverse-lms` project:

1. Authentication → Sign-in method → Email/Password: enable
   **Email link (passwordless sign-in)**. Password sign-in and anonymous authentication
   are not needed for this verification-only integration.
2. Authentication → Settings → Authorized domains: add `mittyverse-api.onrender.com`.
3. Keep Firebase's default hosted email action handler. Its email-link web flow uses
   the continue URL supplied by the server. The callback accepts Firebase's
   `mode=signIn`, `oobCode`, and challenge/continueUrl values. There is no separate
   email-link template shown in this console. Do not change the global action URL:
   a custom action URL applies to other email templates too. Browser forwarding to
   the API confirmation page was verified with a real received email on 20 December.
   Do not configure Dynamic Links.
4. First deploy this API code while keeping the current email-provider settings, and
   publish the compatible mobile update. Only after the new API is healthy, in Render
   set `EMAIL_PROVIDER=firebase`, `FIREBASE_WEB_API_KEY` to this project's
   Firebase Web API key, and `PUBLIC_BASE_URL=https://mittyverse-api.onrender.com`.
   The key must allow the Identity Toolkit API from this backend. An Android-only
   application restriction cannot authorize a server-side REST request. Use a
   suitable existing or separately managed restricted API key; never use an Admin
   private key here. No additional service-account private key is needed.
5. Saving these environment values redeploys the API. Verify it still runs the new
   email-link implementation. The Android OTA targets runtime `1.2.0`.
   This change adds no native modules and needs no replacement APK. Older clients
   without link UI fail closed and must receive a compatible update or the new app.
6. Policy should show `required: true`, `available: true`, `method: firebase_link`.
   This confirms configured values only. Verify actual email receipt, browser
   confirmation, return to app and successful parent/student/parent-created-child
   signup before calling delivery complete. Test with a mailbox owned by the tester.

**Quota:** Firebase documents only **5 email-link sign-in emails/day on Spark**;
Blaze allows 25,000/day. This is different from the 1,000/day quota for ordinary
Firebase address-verification emails. This integration uses passwordless links to
support separate parent/student passwords for the same mailbox without copying those
passwords into Firebase. Billing is not enabled automatically. Confirm the current
project plan/quotas before opening public signup.

Security/implementation:

- The server sends and validates action codes through Firebase's official Auth REST
  endpoints; browser text and app-provided verified flags are never trusted.
- The existing expiring signup challenge collection holds a hash of an independent
  random app proof. `firebase:pending:` / `firebase:verified:` prefixes separate its
  two states from six-digit OTP challenges. No schema migration/reset is required.
- Proof is returned only to the originating app, never embedded in the email URL.
  The confirmation page requires entering the signup email and submitting a form;
  opening the URL with GET does not consume the Firebase code or verify a challenge.
- The app proof must match the email, current challenge, Firebase-verified state and
  15-minute session expiry. It is consumed transactionally with account creation.
  Resending after 60 seconds invalidates the old challenge; replay is rejected.
- Firebase creates a mailbox identity when its link is completed. It does not grant
  an LMS role/session; application account creation and normal role checks are separate.
- Firebase response tokens are discarded by the server. No Firebase SDK, Admin key,
  service-account credentials or additional mobile secrets are required.
- The user confirmed receiving the phone test push after installing Android 1.2.0.
  Class/video and parent scheduled delivery still need their own physical tests.
- API commit `cf60adc` is live on Render. Android runtime `1.2.0` production OTA was
  published by the user: group `3c4b31ea-04a5-4ebb-9585-892273da6ed3`, Android update
  `01a28fe9-5d22-7ff0-863a-c413afaacdab`.
- Render now uses `EMAIL_PROVIDER=firebase`, the existing Firebase Android client API
  key in `FIREBASE_WEB_API_KEY`, and the HTTPS `PUBLIC_BASE_URL`. Values were saved
  using Save and deploy; deployment `dep-dcjeaelbedkc73fac4ug`. Existing unrelated
  settings were preserved. No new key was created or API-key restrictions weakened.
- Live policy returned HTTP 200 with `required: true`, `available: true`,
  `method: firebase_link`. A real POST `/auth/email-link` to the company mailbox
  returned HTTP 200. The email arrived in its Gmail Inbox; the link forwarded from
  Firebase's default handler to the API page. Entering the company email and confirming
  produced **Email verified. Return to the Mittyverse app…**. Firebase delivery and
  browser verification are therefore verified, not merely provider acceptance.
- This delivery test created no LMS account. The short-lived app proof was discarded.
  Full student/parent/parent-created-child signup from the physical app, proof
  consumption, resend/expiry and class/scheduled push flows still need live checks.
  Spark remains limited to five email-link messages/day; this test used one message.
- Local verification: 19 auth tests passed, API typecheck/build/lint passed, mobile
  typecheck/lint passed with the same nine existing warnings. An initial sequential
  run had 52 passes, 13 skips and one existing pickup test timeout against the remote
  database; no production database reset, seeding or migration was run.
- Company Chrome session verified as `mittyversemakerspace@gmail.com`. Firebase Auth
  initialized; email-link provider saved and shown Enabled. Added and verified
  `mittyverse-api.onrender.com` in authorized domains. The project remains on Spark;
  no billing change or new private key was made. The existing email templates were
  left unchanged. CLI network resolution and Git-index writes remain blocked in this
  agent's environment; the user performed the source push and OTA publish.

Sources: [Firebase email links](https://firebase.google.com/docs/auth/web/email-link-auth),
[Auth REST sendOobCode](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/sendOobCode),
[Auth REST signInWithEmailLink](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/signInWithEmailLink),
[Firebase email quotas](https://firebase.google.com/docs/auth/limits).

## 1. Email OTP without company DNS access: Brevo

1. Open https://www.brevo.com/ and sign up with the company email
   `mittyversemakerspace@gmail.com`. Verify the signup email and complete the business profile.
2. Open Settings → Senders, Domains, IPs → Senders → Add a sender.
   Name: `Mittyverse`; email: `mittyversemakerspace@gmail.com`.
   Save, enter the code Brevo emails to that address, and verify the sender.
3. Open Transactional emails and confirm sending is enabled for the account.
   If Brevo requests account activation/review, complete it before proceeding.
4. Open the account's SMTP & API / API Keys area and generate a v3 API key named
   `Mittyverse OTP`. This is an API key, not an SMTP password.
5. In Render → `mittyverse-api` → Environment, add:

   ```text
   EMAIL_PROVIDER=brevo
   BREVO_API_KEY=<paste the API key directly in Render>
   OTP_FROM_EMAIL=mittyversemakerspace@gmail.com
   ```

6. Save, rebuild/redeploy, then open
   https://mittyverse-api.onrender.com/api/v1/auth/email-verification.
   The data must say `required: true` and `available: true`.
   This confirms configuration only, not actual inbox delivery.
7. Test signup with a mailbox you own. Confirm receipt in the inbox/spam, 6-digit entry,
   expiry after 5 minutes, resend after 60 seconds, and account creation only after
   the correct code. A code is consumed once and locks after five wrong attempts.
   Test both student and parent signup; parent-created child signup also uses the policy.

Students/parents can use their own Gmail or other valid addresses. They do not need
a Mittyverse-domain email. Brevo may replace an unauthenticated/Gmail sender address
with a Brevo-controlled sending domain. An authenticated company domain is preferable
once DNS access is available. Provider account approval and quotas still apply.

The existing Resend integration remains available: later use `EMAIL_PROVIDER=resend`,
`RESEND_API_KEY` and a verified-domain `OTP_FROM_EMAIL`. Do not configure a Gmail
address as a Resend sender.

Sources: [Brevo sender verification](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email),
[sender replacement](https://help.brevo.com/hc/en-us/articles/16045394674066-Troubleshooting-Domain-authentication),
[transactional API](https://developers.brevo.com/reference/send-transac-email).

## 2. Firebase for the company Android app

1. Sign into https://console.firebase.google.com/ with the company Google account.
   Create a project named `Mittyverse LMS`. Google Analytics is optional for push.
2. Project settings → General → Your apps → Add app → Android.
   Android package: **`com.mittyverse.app`**, nickname `Mittyverse Android`.
   SHA certificate values are not required for this FCM setup.
3. Register the app and download **`google-services.json`**. This is the Android
   client configuration, not a service-account private key.
4. In https://expo.dev/accounts/mittyverse-1/projects/mittyverse/environment-variables,
   add a **File** variable named **`GOOGLE_SERVICES_JSON`**, environment **production**.
   Upload the Android `google-services.json` and save it with Secret visibility.
   The dynamic Expo config reads this path when building the APK.
5. In Firebase Project settings → Cloud Messaging, confirm Firebase Cloud Messaging
   API (V1) is enabled. Use the Google Cloud API management link if it needs enabling.
6. Firebase Project settings → Service accounts → Firebase Admin SDK → Generate new
   private key → Generate key. Save this second JSON securely outside the repository.
7. Open the same company Expo project → Settings → Credentials → Android →
   `com.mittyverse.app` → Service credentials → **FCM V1 service account key** → Add.
   Upload the private-key JSON from step 6. Both files must belong to the same Firebase project.
   If the dashboard layout differs, the EAS CLI path is:
   `eas credentials` → Android → production → Google Service Account →
   Manage Google Service Account Key for Push Notifications (FCM V1) → Upload new key.

**Do not upload the service-account key as GOOGLE_SERVICES_JSON.** It must never be
packaged in the APK. Do not use the obsolete FCM legacy server-key instructions.

Source: [Expo FCM V1 setup](https://docs.expo.dev/push-notifications/fcm-credentials/).

## 3. Build and verify after configuration

- Tell the developer the provider setup is saved; no keys are needed in chat.
- Build a new Android APK with a new app/runtime version before installing it.
  OTA updates cannot add missing Firebase native configuration to an existing APK.
- Install the APK, sign in, allow notification permission, then open More →
  Phone notifications → Enable / retry → Send test notification.
- Test a mentor class/video post with the student app backgrounded/closed.
- Test a scheduled session with the parent app closed: linked child name, session
  title, IST timing, ending-soon countdown and ended alert. Test pickup approvals too.
- The test button means Expo accepted the message; it does not prove phone delivery.
  Receipt errors and the actual phone notification must also be checked.
- Android notification settings, DND, force-stop and OEM battery restrictions affect
  delivery/sound/vibration. The app cannot override user or OS controls.
- iOS remote push requires separate Apple/APNs credentials and an iOS build.

## 4. Backend must stay awake for timed alerts

The current worker checks due notifications every 30 seconds while the API is running.
Render Free sleeps after 15 minutes without inbound traffic. Timed session reminders
can therefore be late or missed while it sleeps. Use an always-running service instance
for the 15-minute/end alerts. No billing change is made by this code or guide.

Source: [Render Free service limits](https://render.com/docs/free#spinning-down-on-idle).

## Engineering verification — 19 December 2026

- Code deployed from `c5d1a1b`. Typechecks, API build/lint and mobile typecheck/lint pass
  (mobile retains nine pre-existing warnings).
- Full isolated MongoDB regression: **57 passed, 0 failed**, run sequentially. A parallel
  run against remote Atlas hit timeouts; both affected suites passed in isolation too.
- Production OTP policy currently reports `required: true, available: false`; provider
  values still need to be configured by the company. No real inbox delivery is claimed.
- Authenticated production push self-test returns the expected 409 for an account
  with no registered phones; zero notifications were sent during this check.
- Android OTA manifests verified on production: runtime 1.0.0
  `01a28dca-9e03-7aca-a936-1f5a2d6a7362` (OTP UI); runtime 1.1.0
  `01a28dc9-faa5-7cea-9b47-ab8a1154c1fa` (OTP + push fixes/self-test).
- Firebase credentials, a new notification-enabled APK, actual inbox delivery and real
  phone receipt/vibration checks remain dependent on the setup above.

## Firebase connection verified

- Firebase project `mittyverse-lms`, sender ID `187566640300`, created in the company Google session.
- Android client `com.mittyverse.app` / app ID `1:187566640300:android:0807c292c0aac9d53a2309`.
- FCM V1 API confirmed enabled in Firebase.
- Android client config saved as production secret file variable `GOOGLE_SERVICES_JSON` on company Expo project `mittyverse-1/mittyverse`.
- With explicit user approval, the downloaded service-account key was uploaded and assigned to `com.mittyverse.app` for FCM V1; the Expo credentials screen confirmed Firebase project `mittyverse-lms` and service account `firebase-adminsdk-fbsvc@mittyverse-lms.iam.gserviceaccount.com`.
- The temporary workspace service-account JSON was removed after upload. The original downloaded key remains outside Git; do not package it in the app.
- No Android signing keystore is currently assigned in EAS. Before building a replacement APK, verify and reuse the installed app signing key. Do not silently generate a different signing key.
- A new Firebase-configured APK and real-phone delivery tests are still required. Email provider credentials remain separate pending work.

## Native release preparation — 20 December 2026

- Source app/runtime is now `1.2.0`. Android cleartext traffic is disabled; Expo native
  config introspection confirmed `android:usesCleartextTraffic="false"` and resolved
  the existing Firebase Android client config.
- `notification-apk` extends the production build, uses the production environment,
  increments the remote Android version code, and produces an internal APK using
  explicitly supplied local signing credentials. It cannot silently generate a key.
- Historical `E:/mitty/Mittyverse-1.1.0-Android.apk` and
  `E:/mv/android/app/debug.keystore` have the same signing certificate SHA-256:
  `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`.
  This is the existing Android Debug certificate, not a newly generated release key.
  The user extracted the installed phone APK through ADB and verified it with
  apksigner; its certificate SHA-256 exactly matches this existing key.
- After matching the installed certificate, supply the existing key through an ignored
  `apps/mobile/credentials.json` (never commit it), then run
  `eas build --platform android --profile notification-apk`. Do not replace the key
  or uninstall the existing app just to bypass a signing mismatch.
- Mobile typecheck and lint passed with the same nine existing warnings. No application
  JavaScript changed, so there is no compatible OTA fix to publish for older runtimes;
  Firebase and cleartext changes require the new native APK.
- This session's CLI could not resolve Expo, GitHub, npm or Render hosts. ADB listed
  no attached devices even after the user connected the phone. The user's Windows
  PowerShell subsequently confirmed the authorized phone and installed signer.
  Ignored local build credentials reference the existing key. Build, installation,
  live provider policy, inbox delivery and physical push receipt remain unverified.
