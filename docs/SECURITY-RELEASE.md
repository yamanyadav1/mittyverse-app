# Security and notification release checklist

Implemented: production signup requires email verification even when credentials are missing;
10-minute OTP expiry, 60-second resend cooldown and five attempts; account/role checks on every
authenticated request; revocable logout tokens; old sessions invalidated on admin password reset;
private-project gallery filtering; restricted batch enrollment; upload type/byte validation and
image metadata removal; request/upload/link limits; secret redaction; patched dependency overrides.

## Required provider setup (still pending)

1. Create a Resend account. Add an owned sending domain and verify its DNS records.
   Students and parents can receive codes at their personal email addresses.
2. In Render → mittyverse-api → Environment, set `RESEND_API_KEY` and `OTP_FROM_EMAIL`
   (an address on that verified domain), then deploy. Keep secrets out of chat and Git.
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
- Check media privacy: existing Cloudinary/local media URLs are bearer-style public links.
  Filtering gallery/profile APIs does not revoke a previously copied media URL. Private media
  needs authenticated storage/delivery and migration of existing files before confidential use.
- Native Android cleartext networking must be disabled in the next Firebase-enabled APK.
- Test OTP delivery in real inboxes, Firebase delivery/receipts and physical-device permissions.
- Offline logout clears local credentials; server revocation requires connectivity.

This is a targeted engineering review and regression suite, not a guarantee of complete security
or a substitute for an independent production penetration test.
