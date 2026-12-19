# Company email OTP and Android push setup

The integration code is ready for configuration. Live email delivery and real-phone
push are not complete until these external accounts/credentials are configured and tested.
Use company-controlled accounts. Never paste API keys or private-key JSON into chat/Git.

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
