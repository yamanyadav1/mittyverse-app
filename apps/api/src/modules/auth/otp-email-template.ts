/** Email-client compatible HTML; no scripts, forms, tracking pixels or verification links. */
export function signupOtpEmail(code: string, logoUrl: string) {
  if (!/^\d{6}$/.test(code)) throw new Error('Invalid email code');
  const logo = logoUrl.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Verify your email · Mittyverse</title></head>
<body style="margin:0;padding:0;background:#f6f4f9;font-family:Arial,Helvetica,sans-serif;color:#1a1c1c">
<div style="display:none;max-height:0;overflow:hidden">Your Mittyverse verification code. Valid for 5 minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f4f9"><tr><td align="center" style="padding:36px 16px">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="width:100%;max-width:520px;background:#fff;border:1px solid #e9e5ef;border-radius:16px"><tr><td style="padding:36px 32px">
<img src="${logo}" width="180" alt="Mittyverse Makerspace" style="display:block;width:180px;max-width:100%;height:auto;border:0;margin:0 0 32px">
<p style="margin:0 0 12px;font-size:11px;font-weight:700;letter-spacing:1.6px;color:#522e90">EMAIL VERIFICATION</p>
<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:30px;line-height:1.25">Your next step starts here.</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.65;color:#655b70">Enter this code in the Mittyverse app to verify your email and continue setting up your account.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:22px 12px;background:#efe6fc;border-radius:12px;color:#2a1452;font-size:34px;font-weight:700;letter-spacing:8px;font-family:Consolas,monospace">${code}</td></tr></table>
<p style="margin:18px 0 28px;font-size:13px;line-height:1.6;color:#655b70">This code expires in <strong>5 minutes</strong>. Use the latest code if you requested more than one.</p>
<p style="margin:0;padding-top:24px;border-top:1px solid #e9e5ef;font-size:13px;line-height:1.7;color:#655b70">Keep this code private. If you didn’t request it, you can safely ignore this email.</p>
<p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#2a1452">Team Mittyverse Makerspace</p>
</td></tr></table><p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#7c7385">Mittyverse Makerspace · Learn. Create. Explore.</p>
</td></tr></table></body></html>`;
}
