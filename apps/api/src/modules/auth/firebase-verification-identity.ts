import { readFileSync } from 'node:fs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

import { env } from '../../config/env.ts';
import { ApiError } from '../../utils/ApiError.ts';

const accountSchema = z.object({
  type: z.literal('service_account'),
  project_id: z.string(),
  client_email: z.email(),
  private_key: z.string().startsWith('-----BEGIN PRIVATE KEY-----'),
  private_key_id: z.string().optional(),
});
type ServiceAccount = z.infer<typeof accountSchema>;
let credentials: { path: string; project: string; account: ServiceAccount } | undefined;
let oauth: { path: string; token: string; expiresAt: number } | undefined;

function unavailable() {
  return new ApiError(
    503,
    'Email verification is unavailable. Please try again later.',
    'EMAIL_OTP_UNAVAILABLE',
  );
}

function serviceAccount() {
  const path = env.FIREBASE_SERVICE_ACCOUNT_FILE;
  if (!path) return undefined;
  if (credentials?.path === path && credentials.project === env.FIREBASE_PROJECT_ID)
    return credentials.account;
  try {
    const account = accountSchema.parse(JSON.parse(readFileSync(path, 'utf8')));
    if (
      account.project_id !== env.FIREBASE_PROJECT_ID ||
      !account.client_email.endsWith(`@${env.FIREBASE_PROJECT_ID}.iam.gserviceaccount.com`)
    )
      return undefined;
    credentials = { path, project: env.FIREBASE_PROJECT_ID, account };
    return account;
  } catch {
    // Never log credential contents, filesystem errors containing them, or provider token bodies.
    return undefined;
  }
}

export const firebaseVerificationIdentityReady = () => !!serviceAccount();

type FirebaseResponse = {
  access_token?: string;
  expires_in?: number;
  localId?: string;
  idToken?: string;
  email?: string;
  users?: { localId: string; email?: string; disabled?: boolean; emailVerified?: boolean }[];
};

async function request(url: string, init: RequestInit): Promise<FirebaseResponse> {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(8_000) });
    if (response.status === 429)
      throw new ApiError(
        429,
        'Too many verification requests. Try again later.',
        'EMAIL_LINK_RATE_LIMITED',
      );
    if (!response.ok) throw unavailable();
    return (await response.json()) as FirebaseResponse;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw unavailable();
  }
}

async function oauthToken(account: ServiceAccount) {
  const path = env.FIREBASE_SERVICE_ACCOUNT_FILE!;
  if (oauth?.path === path && oauth.expiresAt > Date.now()) return oauth.token;
  // Google's documented service-account JWT bearer exchange, using the existing JWT library.
  let assertion: string;
  try {
    assertion = jwt.sign(
      { scope: 'https://www.googleapis.com/auth/identitytoolkit' },
      account.private_key,
      {
        algorithm: 'RS256',
        issuer: account.client_email,
        audience: 'https://oauth2.googleapis.com/token',
        expiresIn: 3600,
        keyid: account.private_key_id,
      },
    );
  } catch {
    throw unavailable();
  }
  const result = await request('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  if (!result.access_token || !Number.isFinite(result.expires_in) || result.expires_in! <= 60)
    throw unavailable();
  oauth = {
    path,
    token: result.access_token,
    expiresAt: Date.now() + (Math.min(result.expires_in!, 3600) - 60) * 1000,
  };
  return oauth.token;
}

/** Mint a server-only identity for sending VERIFY_EMAIL, never an LMS login or a client credential. */
export async function firebaseVerificationIdToken(email: string) {
  const account = serviceAccount();
  if (!account || !env.FIREBASE_WEB_API_KEY) throw unavailable();
  const accessToken = await oauthToken(account);
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };
  const base = 'https://identitytoolkit.googleapis.com/v1';
  const key = encodeURIComponent(env.FIREBASE_WEB_API_KEY);
  const lookup = await request(`${base}/projects/${env.FIREBASE_PROJECT_ID}/accounts:lookup`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ email: [email] }),
  });
  const existing = lookup.users?.[0];
  if (existing && (existing.disabled || existing.email?.toLowerCase() !== email))
    throw unavailable();
  // Reuse an existing mailbox identity, including identities created by the earlier link flow.
  // Never reset its password, emailVerified flag, providers or disabled status.
  const user =
    existing ??
    (await request(`${base}/accounts:signUp?key=${key}`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ email }),
    }));
  if (
    !user.localId ||
    user.localId.length > 128 ||
    (user.email && user.email.toLowerCase() !== email)
  )
    throw unavailable();
  let customToken: string;
  try {
    customToken = jwt.sign({ uid: user.localId }, account.private_key, {
      algorithm: 'RS256',
      issuer: account.client_email,
      subject: account.client_email,
      audience:
        'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
      expiresIn: 300,
      keyid: account.private_key_id,
    });
  } catch {
    throw unavailable();
  }
  const result = await request(`${base}/accounts:signInWithCustomToken?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: customToken, returnSecureToken: true }),
  });
  if (!result.idToken) throw unavailable();
  // The custom-token exchange has no localId in its documented response. Ask
  // Firebase to resolve the resulting token before using it to send email.
  const resolved = await request(`${base}/accounts:lookup?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: result.idToken }),
  });
  const identity = resolved.users?.[0];
  if (
    !identity ||
    identity.disabled ||
    identity.localId !== user.localId ||
    identity.email?.toLowerCase() !== email
  )
    throw unavailable();
  return result.idToken;
}

/** Called only after proving the independent secret delivered in this signup email. */
export async function firebaseMailboxIsVerified(email: string) {
  const account = serviceAccount();
  if (!account) throw unavailable();
  const token = await oauthToken(account);
  const result = await request(
    `https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:lookup`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ email: [email] }),
    },
  );
  const user = result.users?.[0];
  return (
    !!user && !user.disabled && user.email?.toLowerCase() === email && user.emailVerified === true
  );
}
