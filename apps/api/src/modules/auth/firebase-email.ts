import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

import { env } from '../../config/env.ts';
import { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import {
  firebaseVerificationIdentityReady,
  firebaseVerificationIdToken,
  firebaseMailboxIsVerified,
} from './firebase-verification-identity.ts';

const expiresAfterSeconds = 900;
const resendAfterSeconds = 60;
const pendingPrefix = 'firebase:pending:';
const verifiedPrefix = 'firebase:verified:';
const actionPath = '/api/v1/auth/email-link/complete';
export const firebaseEmailActionMode = () =>
  env.FIREBASE_EMAIL_MODE === 'verification' ? 'verifyEmail' : 'signIn';
const challengePendingPrefix = () =>
  env.FIREBASE_EMAIL_MODE === 'verification' ? 'firebase:verify-pending:' : pendingPrefix;
const challengeVerifiedPrefix = () =>
  env.FIREBASE_EMAIL_MODE === 'verification' ? 'firebase:verify-confirmed:' : verifiedPrefix;

export const firebaseEmailReady = () =>
  !!env.FIREBASE_WEB_API_KEY &&
  (env.FIREBASE_EMAIL_MODE !== 'verification' || firebaseVerificationIdentityReady()) &&
  (env.NODE_ENV !== 'production' || new URL(env.PUBLIC_BASE_URL).protocol === 'https:');

function unavailable() {
  return new ApiError(
    503,
    'Email verification is unavailable. Please try again later.',
    'EMAIL_OTP_UNAVAILABLE',
  );
}

function invalidLink() {
  return new ApiError(
    400,
    'This verification link is invalid, expired, or already used. Request another link in the app.',
    'EMAIL_LINK_INVALID',
  );
}

function proofHash(email: string, nonce: string, token: string) {
  return createHmac('sha256', env.JWT_SECRET)
    .update(`signup-firebase:${nonce}:${email}:${token}`)
    .digest('hex');
}

function emailSecretHash(email: string, secret: string) {
  return (
    'firebase-email:' +
    createHmac('sha256', env.JWT_SECRET)
      .update(`firebase-email-secret:${email}:${secret}`)
      .digest('hex')
  );
}

/** Firebase validates its own action codes. No client-provided verified flag or token claim is trusted. */
async function firebaseRequest(action: string, body: Record<string, unknown>) {
  if (!firebaseEmailReady()) throw unavailable();
  let response: Response;
  try {
    response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${encodeURIComponent(env.FIREBASE_WEB_API_KEY!)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8_000),
      },
    );
  } catch {
    throw unavailable();
  }
  if (!response.ok) {
    if (response.status === 429)
      throw new ApiError(
        429,
        'Too many verification requests. Please try again later.',
        'EMAIL_LINK_RATE_LIMITED',
      );
    if ((action === 'signInWithEmailLink' || action === 'update') && response.status === 400)
      throw invalidLink();
    throw unavailable();
  }
  try {
    return (await response.json()) as {
      email?: string;
      localId?: string;
      idToken?: string;
      emailVerified?: boolean;
    };
  } catch {
    throw unavailable();
  }
}

export async function sendFirebaseSignupLink(email: string) {
  if (env.EMAIL_PROVIDER !== 'firebase' || !firebaseEmailReady()) throw unavailable();
  const sentAt = new Date();
  const emailSecret = randomUUID();
  // In normal verification mode the email-only secret is hashed in storage and
  // never returned by the send endpoint. The app receives a DIFFERENT proof.
  const nonce =
    env.FIREBASE_EMAIL_MODE === 'verification' ? emailSecretHash(email, emailSecret) : emailSecret;
  const verificationToken = randomUUID();
  // Reuse the expiring signup challenge collection; the prefix separates link proofs from OTP hashes.
  const challenge = {
    nonce,
    codeHash: challengePendingPrefix() + proofHash(email, nonce, verificationToken),
    sentAt,
    expiresAt: new Date(sentAt.getTime() + expiresAfterSeconds * 1000),
    attempts: 0,
    consumedAt: null,
  };
  await prisma.signupEmailOtp.deleteMany({ where: { expiresAt: { lt: sentAt } } });
  const { count } = await prisma.signupEmailOtp.updateMany({
    where: { email, sentAt: { lte: new Date(sentAt.getTime() - resendAfterSeconds * 1000) } },
    data: challenge,
  });
  if (!count) {
    try {
      await prisma.signupEmailOtp.create({ data: { email, ...challenge } });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002')
        throw error;
      throw new ApiError(
        429,
        'Wait a minute before requesting another link.',
        'EMAIL_OTP_COOLDOWN',
      );
    }
  }
  const url = new URL(actionPath, env.PUBLIC_BASE_URL);
  url.searchParams.set('challenge', emailSecret);
  try {
    if (env.FIREBASE_EMAIL_MODE === 'verification') {
      const idToken = await firebaseVerificationIdToken(email);
      await firebaseRequest('sendOobCode', {
        requestType: 'VERIFY_EMAIL',
        idToken,
        continueUrl: url.href,
        canHandleCodeInApp: false,
      });
    } else {
      await firebaseRequest('sendOobCode', {
        requestType: 'EMAIL_SIGNIN',
        email,
        continueUrl: url.href,
        canHandleCodeInApp: true,
      });
    }
  } catch (error) {
    await prisma.signupEmailOtp.deleteMany({ where: { email, nonce } });
    throw error;
  }
  // Only the originating app receives this proof. It is never put in the email URL.
  return { verificationToken, expiresAfterSeconds, resendAfterSeconds };
}

/** Supports a direct continue URL and Firebase's custom action-handler URL. Never redirects. */
export function firebaseLinkChallenge(query: { challenge?: string; continueUrl?: string }) {
  if (query.challenge) return query.challenge;
  try {
    const url = new URL(query.continueUrl!);
    const expected = new URL(actionPath, env.PUBLIC_BASE_URL);
    if (url.origin !== expected.origin || url.pathname !== expected.pathname) throw invalidLink();
    return url.searchParams.get('challenge') ?? '';
  } catch {
    throw invalidLink();
  }
}

export async function completeFirebaseSignupLink(
  email: string,
  nonce: string,
  oobCode: string | undefined,
  mode: 'signIn' | 'verifyEmail' = 'signIn',
) {
  if (env.EMAIL_PROVIDER !== 'firebase' || !firebaseEmailReady()) throw unavailable();
  if (mode !== firebaseEmailActionMode()) throw invalidLink();
  const challenge = await prisma.signupEmailOtp.findUnique({ where: { email } });
  if (
    !challenge ||
    challenge.nonce !== (mode === 'verifyEmail' ? emailSecretHash(email, nonce) : nonce) ||
    challenge.consumedAt ||
    challenge.expiresAt <= new Date()
  )
    throw invalidLink();
  const pending = challengePendingPrefix();
  const verified = challengeVerifiedPrefix();
  if (challenge.codeHash.startsWith(verified)) return;
  if (!challenge.codeHash.startsWith(pending)) throw invalidLink();
  if (mode === 'verifyEmail') {
    // Firebase's default widget applies its action code before continuing here.
    // A prior emailVerified flag ALONE cannot authorize signup: the caller must
    // first prove the fresh email-only secret above, then its separate app proof.
    if (!(await firebaseMailboxIsVerified(email))) throw invalidLink();
  } else {
    if (!oobCode) throw invalidLink();
    const result = await firebaseRequest('signInWithEmailLink', { email, oobCode });
    if (result.email?.toLowerCase() !== email || !result.localId || !result.idToken)
      throw invalidLink();
  }
  const { count } = await prisma.signupEmailOtp.updateMany({
    where: {
      email,
      nonce: challenge.nonce,
      codeHash: challenge.codeHash,
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: { codeHash: verified + challenge.codeHash.slice(pending.length) },
  });
  if (!count) throw invalidLink();
}

export async function withFirebaseSignupEmail<T>(
  email: string,
  token: string | undefined,
  create: (db: Prisma.TransactionClient, verifiedAt?: Date) => Promise<T>,
) {
  if (!firebaseEmailReady()) throw unavailable();
  if (!token)
    throw new ApiError(
      400,
      'Verify your email using the link in your inbox. Update the app if you only see a code field.',
      'EMAIL_LINK_REQUIRED',
    );
  const challenge = await prisma.signupEmailOtp.findUnique({ where: { email } });
  if (!challenge || challenge.consumedAt || challenge.expiresAt <= new Date()) throw invalidLink();
  const expected = challengeVerifiedPrefix() + proofHash(email, challenge.nonce, token);
  const actual = challenge.codeHash;
  if (
    actual.length !== expected.length ||
    !timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
  ) {
    throw new ApiError(
      400,
      env.FIREBASE_EMAIL_MODE === 'verification'
        ? 'Open the latest verification email, verify it on Firebase, tap Continue, then confirm your signup email on the Mittyverse page before returning here.'
        : 'Email is not verified yet. Open the latest email link, confirm it, then return here.',
      'EMAIL_LINK_PENDING',
    );
  }
  return prisma.$transaction(async (tx) => {
    const verifiedAt = new Date();
    const { count } = await tx.signupEmailOtp.updateMany({
      where: {
        email,
        nonce: challenge.nonce,
        codeHash: actual,
        consumedAt: null,
        expiresAt: { gt: verifiedAt },
      },
      data: { consumedAt: verifiedAt },
    });
    if (!count) throw invalidLink();
    return create(tx, verifiedAt);
  });
}
