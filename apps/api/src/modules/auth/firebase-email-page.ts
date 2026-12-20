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
  const verified = !form && message?.startsWith('Email verified.');
  const title = form ? 'Confirm your email' : verified ? 'Email verified' : 'Let’s try that again';
  const description =
    message ??
    'Enter the email you used to sign up. Once confirmed, return to the app to finish creating your account.';
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><meta name="color-scheme" content="light">
<title>${escapeHtml(title)} · Mittyverse</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100svh;background:#f9f9f9;color:#1a1c1c;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:flex;flex-direction:column}
header{padding:32px clamp(24px,6vw,80px);display:flex;align-items:center;gap:12px}.brand{font-size:20px;font-weight:800;letter-spacing:-.5px;color:#2a1452}.brand small{display:block;font-size:10px;letter-spacing:2.1px;text-transform:uppercase;font-weight:600;margin-top:3px;color:#655b70}.mark{width:38px;height:38px;flex:none;color:#522e90}
main{flex:1;display:grid;place-items:center;padding:24px 20px 56px}.card{width:100%;max-width:480px;padding:clamp(28px,6vw,44px);background:#fff;border:1px solid #e9e5ef;border-radius:24px;box-shadow:0 12px 40px #2a14520a}.status{width:56px;height:56px;border-radius:16px;background:${verified ? '#e8f7ee' : '#efe6fc'};color:${verified ? '#16673c' : '#522e90'};display:grid;place-items:center;margin-bottom:28px}.status svg{width:27px;height:27px}.eyebrow{font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#655b70;margin:0 0 10px}h1{font-family:Georgia,"Times New Roman",serif;font-size:clamp(28px,6vw,36px);letter-spacing:-.8px;line-height:1.16;margin:0 0 18px}p{font-size:15px;line-height:1.65;color:#655b70;margin:0 0 28px}label{display:block;font-size:13px;font-weight:650;margin-bottom:9px}input[type=email]{display:block;width:100%;min-height:50px;border:1px solid #d6cede;border-radius:10px;padding:12px 14px;font:inherit;font-size:16px;color:#1a1c1c;background:#fff}input:focus-visible,button:focus-visible{outline:3px solid #bda4e5;outline-offset:3px}button{width:100%;min-height:50px;margin-top:18px;border:0;border-radius:10px;background:#522e90;color:white;font:inherit;font-size:15px;font-weight:650;cursor:pointer}button:hover{background:#42247a}.note{display:flex;gap:9px;align-items:flex-start;border-top:1px solid #e9e5ef;margin-top:28px;padding-top:20px;font-size:12px;line-height:1.6;color:#655b70}.note svg{width:15px;height:15px;flex:none;margin-top:2px}.next{padding:16px 18px;background:#f5f1fa;border-radius:12px;color:#2a1452;font-size:14px;line-height:1.6}.next strong{display:block;margin-bottom:3px}footer{text-align:center;padding:0 24px 28px;font-size:12px;color:#7c7385}@media(max-width:480px){header{padding:24px}main{padding-top:8px}.card{border-radius:20px;box-shadow:none}}
</style></head><body>
<header><svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><path d="M3 32 14 8l6 14 6-14 11 24H3Z" fill="currentColor"/><path d="m30 4 1.4 3.6L35 9l-3.6 1.4L30 14l-1.4-3.6L25 9l3.6-1.4Z" fill="#f24c5e"/></svg><div class="brand">mittyverse<small>Makerspace</small></div></header>
<main><section class="card" aria-labelledby="page-title">
<div class="status" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${verified ? '<path d="m5 12 4 4L19 6"/>' : form ? '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>' : '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>'}</svg></div>
<div class="eyebrow">${verified ? 'Ready for your next step' : 'Email verification'}</div>
<h1 id="page-title">${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>${
    form
      ? `
<form method="post" action="/api/v1/auth/email-link/complete">
<input type="hidden" name="mode" value="${escapeHtml(form.mode)}">
<input type="hidden" name="challenge" value="${escapeHtml(form.challenge)}">
${form.oobCode ? `<input type="hidden" name="oobCode" value="${escapeHtml(form.oobCode)}">` : ''}
<label for="signup-email">Signup email</label><input id="signup-email" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com" required maxlength="254">
<button type="submit">Confirm email</button></form>
<div class="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><span>This secure step confirms your email. Your account is created when you finish signup in the app.</span></div>`
      : `<div class="next"><strong>${verified ? 'You can close this tab' : 'Request a fresh link'}</strong>${verified ? 'Return to Mittyverse and tap “I’ve verified — create account”.' : 'Open the app and resend your verification email, then use the latest link.'}</div>`
  }
</section></main><footer>Mittyverse Makerspace · Learn. Create. Explore.</footer></body></html>`;
}
