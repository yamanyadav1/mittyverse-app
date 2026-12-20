# OTP verification before onboarding

Account email/password fields now have an inline Verify email action. A six-digit
code is checked through POST /auth/email-otp/verify before a student or parent-created
child advances to interests/profile steps. Parent/mentor registration also uses the
inline code panel. No browser link is opened by these screens.

Codes expire after five minutes, resends have a 60-second cooldown, and five incorrect
attempts exhaust a challenge. Early verification creates no LMS account. It exchanges
the code atomically for a hashed, email-bound, single-use 30-minute proof so users can
complete onboarding. Final account creation consumes that proof in its transaction.
Changing the email requires another verification. Proof expiry keeps form answers and
returns the user to the account step. Existing login passwords and FCM are unchanged.

OTP emails include both plain text and email-client-compatible HTML, the actual
Mittyverse wordmark from the mobile assets, a readable code and expiry/security text.
Only the fixed public company logo is served at /api/v1/brand/mittyverse-logo.png;
private user photos remain protected. Logos in message content do not guarantee a
sender avatar in every inbox client.

## Activation gate

The current production sender is still Firebase verification links. Do not publish
the new mobile OTP-only flow until Brevo is configured and real delivery is verified.
No link-to-OTP cutover or successful real OTP email is claimed by the implementation.

1. Company owner signs into Brevo Free and completes sending-account approval and
   verification of the company sender. Keep API keys out of chat and Git.
2. Configure Render EMAIL_PROVIDER=brevo, BREVO_API_KEY and OTP_FROM_EMAIL using that
   verified sender; retain Firebase FCM credentials. No paid upgrade is authorized.
3. Confirm policy required/available, send a real OTP to an approved inbox, inspect
   the logo/layout and check the six-digit code using the new verify endpoint or app.
4. Publish a compatible production Android runtime 1.2.0 OTA and test account-step
   verification, next-step gating, resend, expiry, email edits and final signup on phone.

Older clients can still consume a code directly at signup during the rollout; no
schema migration/reset/seed is required. When Brevo is selected, Firebase link proofs
cannot create accounts. Archive old provider keys only after verifying their consumers;
the existing Firebase service account is also used for push and must not be deleted.
