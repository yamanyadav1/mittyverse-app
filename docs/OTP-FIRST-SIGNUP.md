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

## OTP rollout record — 20 December 2026

This section supersedes older Firebase-link/setup-pending statements below.

- Branded six-digit OTP signup code is on main in `738cb81c5eb213e4b43826fe8e4321f98b693aaa`; its main GitHub CI run 89 completed successfully.
- The supplied rollout transcript reports the verified Brevo sender and Render secret configuration completed, branded inbox delivery checked, OTP accepted and reuse rejected. These live checks were reported from the earlier session, not repeated during this documentation update. Firebase FCM credentials remain in use for push.
- Owner supplied successful production Android runtime 1.2.0 OTA publication: group `024d8814-6fea-44bf-a6c6-d923044e891f`, Android update `01a29307-427d-7f71-972e-93a5e956f1fd`, message "OTP verification before onboarding".
- Account email/password → Verify email → six-digit code → Verify & continue → next onboarding step. OTP expiry: five minutes; resend cooldown: 60 seconds; five incorrect attempts. The email-bound onboarding proof is hashed, single-use and valid for 30 minutes.
- Full physical-phone signup, resend/expiry, changed-email handling and final account creation remain owner acceptance checks; OTA publication alone does not prove these passed.
- A fresh comparison found all 53 changed/new non-documentation project files in the local working tree already match main, including the logo asset. Local documentation is older and must not overwrite newer security evidence. The dirty local `38cf80c*` marker is not the current GitHub release commit.
- No paid service, production reset, seed or migration was performed for this Git update. AWS remains company-owned. Credential rotation/MFA, current full MongoDB backup with isolated restore and remaining device/role tests stay pending.

## Deployment configuration

Render uses EMAIL_PROVIDER=brevo, BREVO_API_KEY and OTP_FROM_EMAIL with the verified sender. Keep these values out of Git/chat. Retain Firebase push credentials. No paid upgrade is authorized. Before a future rollout, recheck policy availability and real inbox delivery.

Older clients can still consume a code directly at signup during the rollout; no
schema migration/reset/seed is required. When Brevo is selected, Firebase link proofs
cannot create accounts. Archive old provider keys only after verifying their consumers;
the existing Firebase service account is also used for push and must not be deleted.

## Verify email button correction — 20 December 2026

Owner reported the verification button remained grey on phone. Previously signup
validation silently disabled it (including name/DOB/password rules on student signup).
The button now remains tappable and shows the exact first validation problem without
sending an OTP until valid. Parent and mentor email checks normalize whitespace/case.
OTP verification also checks the current form; pending requests and resend cooldown
still disable repeat taps. Password rules and server-side verification remain enforced.

Validation: mobile typecheck and lint passed (nine pre-existing lint warnings).
An isolated component interaction check passed invalid-send, valid-send,
invalid-verify, valid-verify and cooldown cases with mocked requests; no real OTP was sent.
A new production runtime 1.2.0 OTA and owner phone acceptance are still required.
