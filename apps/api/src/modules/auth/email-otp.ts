import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';

import { env } from '../../config/env.ts';
import { Prisma } from '../../generated/prisma/client.ts';
import { logger } from '../../lib/logger.ts';
import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { firebaseEmailReady, withFirebaseSignupEmail } from './firebase-email.ts';

const expiresAfterSeconds = 300;
const resendAfterSeconds = 60;
const maxAttempts = 5;

export const signupEmailDeliveryReady = () =>
  env.EMAIL_PROVIDER === 'firebase'
    ? firebaseEmailReady()
    : !!(
        env.OTP_FROM_EMAIL &&
        (env.EMAIL_PROVIDER === 'brevo' ? env.BREVO_API_KEY : env.RESEND_API_KEY)
      );
export const signupEmailVerificationRequired = () =>
  env.EMAIL_PROVIDER === 'firebase' || env.NODE_ENV === 'production' || signupEmailDeliveryReady();

function codeHash(email: string, nonce: string, code: string) {
  return createHmac('sha256', env.JWT_SECRET)
    .update(`signup-otp:${nonce}:${email}:${code}`)
    .digest('hex');
}

function invalidCode() {
  return new ApiError(
    400,
    'That code is incorrect, expired, or already used. Check the code or request a new one.',
    'EMAIL_OTP_INVALID',
  );
}

export async function sendSignupCode(email: string) {
  if (env.EMAIL_PROVIDER === 'firebase')
    throw new ApiError(
      400,
      'Email verification now uses a link. Please update the app.',
      'EMAIL_LINK_REQUIRED',
    );
  if (!signupEmailDeliveryReady()) {
    throw new ApiError(503, 'Signup email verification is unavailable', 'EMAIL_OTP_UNAVAILABLE');
  }

  const sentAt = new Date();
  const nonce = randomUUID();
  const code = String(randomInt(1_000_000)).padStart(6, '0');
  const challenge = {
    nonce,
    codeHash: codeHash(email, nonce, code),
    sentAt,
    expiresAt: new Date(sentAt.getTime() + expiresAfterSeconds * 1000),
    attempts: 0,
    consumedAt: null,
  };
  const cooldown = new Date(sentAt.getTime() - resendAfterSeconds * 1000);
  await prisma.signupEmailOtp.deleteMany({ where: { expiresAt: { lt: cooldown } } });
  const { count } = await prisma.signupEmailOtp.updateMany({
    where: { email, sentAt: { lte: cooldown } },
    data: challenge,
  });
  if (!count) {
    try {
      await prisma.signupEmailOtp.create({ data: { email, ...challenge } });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
        throw error;
      }
      throw new ApiError(
        429,
        'Wait a minute before requesting another code.',
        'EMAIL_OTP_COOLDOWN',
      );
    }
  }

  try {
    const text = `Your Mittyverse signup code is ${code}. It expires in ${expiresAfterSeconds / 60} minutes. If you did not request this code, you can ignore this email.`;
    const brevo = env.EMAIL_PROVIDER === 'brevo';
    const result = await fetch(
      brevo ? 'https://api.brevo.com/v3/smtp/email' : 'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(brevo
            ? { 'api-key': env.BREVO_API_KEY! }
            : {
                Authorization: `Bearer ${env.RESEND_API_KEY}`,
                'Idempotency-Key': `signup-otp/${nonce}`,
              }),
        },
        body: JSON.stringify(
          brevo
            ? {
                sender: { name: 'Mittyverse', email: env.OTP_FROM_EMAIL },
                to: [{ email }],
                subject: 'Your Mittyverse signup code',
                textContent: text,
              }
            : {
                from: `Mittyverse <${env.OTP_FROM_EMAIL}>`,
                to: [email],
                subject: 'Your Mittyverse signup code',
                text,
              },
        ),
        signal: AbortSignal.timeout(8_000),
      },
    );
    if (!result.ok) throw new Error(`${env.EMAIL_PROVIDER} returned HTTP ${result.status}`);
  } catch (err) {
    logger.warn({ err }, 'Signup email delivery failed');
    await prisma.signupEmailOtp.deleteMany({ where: { email, nonce } });
    throw new ApiError(503, 'Could not send your code. Please try again.', 'EMAIL_OTP_UNAVAILABLE');
  }

  return { expiresAfterSeconds, resendAfterSeconds };
}

/** Consume the code and create the account atomically, so retries cannot reuse a code. */
export async function withSignupEmail<T>(
  email: string,
  code: string | undefined,
  create: (db: Prisma.TransactionClient, verifiedAt?: Date) => Promise<T>,
  firebaseEmailToken?: string,
) {
  if (env.EMAIL_PROVIDER === 'firebase')
    return withFirebaseSignupEmail(email, firebaseEmailToken, create);
  if (!signupEmailVerificationRequired()) return create(prisma);
  if (!signupEmailDeliveryReady())
    throw new ApiError(
      503,
      'Email verification is being set up. Please try again later.',
      'EMAIL_OTP_UNAVAILABLE',
    );
  if (!code)
    throw new ApiError(
      400,
      'Verify your email before creating your account.',
      'EMAIL_OTP_REQUIRED',
    );

  const challenge = await prisma.signupEmailOtp.findUnique({ where: { email } });
  const now = new Date();
  if (
    !challenge ||
    challenge.consumedAt ||
    challenge.expiresAt <= now ||
    challenge.attempts >= maxAttempts
  ) {
    throw invalidCode();
  }

  const where = {
    email,
    nonce: challenge.nonce,
    consumedAt: null,
    attempts: { lt: maxAttempts },
  };
  const expected = Buffer.from(challenge.codeHash, 'hex');
  const actual = Buffer.from(codeHash(email, challenge.nonce, code), 'hex');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    await prisma.signupEmailOtp.updateMany({ where, data: { attempts: { increment: 1 } } });
    throw invalidCode();
  }

  return prisma.$transaction(async (tx) => {
    const verifiedAt = new Date();
    const { count } = await tx.signupEmailOtp.updateMany({
      where: { ...where, expiresAt: { gt: verifiedAt } },
      data: { consumedAt: verifiedAt },
    });
    if (!count) throw invalidCode();
    return create(tx, verifiedAt);
  });
}
