# Signup password and verification experience

## OTP rollout record — 20 December 2026

This section supersedes older Firebase-link/setup-pending statements below.

- Branded six-digit OTP signup code is on main in `738cb81c5eb213e4b43826fe8e4321f98b693aaa`; its main GitHub CI run 89 completed successfully.
- The supplied rollout transcript reports the verified Brevo sender and Render secret configuration completed, branded inbox delivery checked, OTP accepted and reuse rejected. These live checks were reported from the earlier session, not repeated during this documentation update. Firebase FCM credentials remain in use for push.
- Owner supplied successful production Android runtime 1.2.0 OTA publication: group `024d8814-6fea-44bf-a6c6-d923044e891f`, Android update `01a29307-427d-7f71-972e-93a5e956f1fd`, message "OTP verification before onboarding".
- Account email/password → Verify email → six-digit code → Verify & continue → next onboarding step. OTP expiry: five minutes; resend cooldown: 60 seconds; five incorrect attempts. The email-bound onboarding proof is hashed, single-use and valid for 30 minutes.
- Full physical-phone signup, resend/expiry, changed-email handling and final account creation remain owner acceptance checks; OTA publication alone does not prove these passed.
- A fresh comparison found all 53 changed/new non-documentation project files in the local working tree already match main, including the logo asset. Local documentation is older and must not overwrite newer security evidence. The dirty local `38cf80c*` marker is not the current GitHub release commit.
- No paid service, production reset, seed or migration was performed for this Git update. AWS remains company-owned. Credential rotation/MFA, current full MongoDB backup with isolated restore and remaining device/role tests stay pending.


New passwords require at least 12 characters, uppercase and lowercase letters, a
number and a non-whitespace symbol, with at most 72 UTF-8 bytes for bcrypt. A small
set of predictable brand/common-word patterns is rejected. Signup, parent-created
children, admin password resets and the owner-run admin tool use the same API policy.
Existing passwords continue working at login. This change does not reset any account.

The app shows a live requirement checklist on new-password fields. Admin reset Save
is disabled until the password meets the policy; the API independently validates it.
The owner-run admin reset tool also revokes prior sessions when resetting an account.

The API-hosted email confirmation, success and error pages now use Mittyverse colors,
responsive cards, clear next steps and accessible labels/focus states. GET is still
inert, form confirmation remains POST, all dynamic text is escaped, and the page loads
no JavaScript or external assets. Email proofs and Firebase delivery mode are unchanged.

Firebase's first two hosted verification screens remain provider-controlled. Replacing
those screens requires configuring a custom email action handler in Firebase templates.
This project's previous attempt returned EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED. Styling the
API page does not resolve that provider restriction, and no billing or sender change
is made by this release. See https://firebase.google.com/docs/auth/custom-email-handler.

Validation: 79 targeted API tests passed; API typechecks, lint and build passed. Mobile
typecheck and lint passed with nine existing warnings. Browser visual preview was blocked
because available Chrome windows were minimized. Production rollout and physical app
acceptance must be recorded separately after deployment and a runtime 1.2.0 OTA.


## Verified rollout — 20 December 2026

- PR #4 passed both GitHub CI jobs (including isolated API integration) and merged as `15ffc00f71f1eeb8c4e9b95cec130625c7f5b8aa`.
- Live API confirmation returned the branded page with inline styles and no scripts. A deliberately weak signup password returned HTTP 400 with uppercase/number/symbol validation errors, before account creation. No production account or existing password was changed during the checks.
- Owner published Android production runtime 1.2.0 OTA group `295df170-0488-427f-bbed-9b9c88a1992d`, Android update `01a292ce-15a5-709b-9292-a62551babe45`. The production Expo manifest served that exact update ID (HTTP 200).
- EAS reported the older dirty local Git marker `38cf80c*`. Before publishing, the local tracked mobile source was compared with current GitHub main; only the intended password-policy/UI files differed, and those selected contents were committed in PR #4. Unrelated local changes were preserved.
- Physical phone receipt of the checklist and fresh branded-page visual acceptance remain owner checks. Firebase's first two hosted screens remain unchanged; the custom-template restriction remains open.
