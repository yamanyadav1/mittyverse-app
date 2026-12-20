# Signup password and verification experience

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
