/** No scripts, third-party assets, automatic verification, or app login tokens on this page. */
const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c]!,
  );

export function firebaseEmailPage(
  form?: { challenge: string; oobCode?: string; mode: 'signIn' | 'verifyEmail' },
  message?: string,
) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Mittyverse email verification</title></head>
<body><main><h1>Verify your Mittyverse email</h1><p>${escapeHtml(message ?? 'Enter the email address you used in the app, then confirm. This does not create your LMS account yet.')}</p>${
    form
      ? `
<form method="post" action="/api/v1/auth/email-link/complete">
<input type="hidden" name="mode" value="${escapeHtml(form.mode)}">
<input type="hidden" name="challenge" value="${escapeHtml(form.challenge)}">
${form.oobCode ? `<input type="hidden" name="oobCode" value="${escapeHtml(form.oobCode)}">` : ''}
<label>Signup email <input name="email" type="email" autocomplete="email" required maxlength="254"></label>
<button type="submit">Verify email</button></form>`
      : ''
  }</main></body></html>`;
}
