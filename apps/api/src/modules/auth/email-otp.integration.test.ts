import { createHmac, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { env } from '../../config/env.ts';
import { prisma } from '../../lib/prisma.ts';
import { verifySignupCode, withSignupEmail } from './email-otp.ts';

describe.runIf(
  process.env.MONGO_TEST_DB === '1' &&
    env.MONGODB_URI.split('?')[0]?.endsWith('/mittyverse_migration_test'),
)('early OTP verification transactions', () => {
  const id = randomUUID();
  const email = `otp-proof-${id}@example.test`;
  const previous = {
    provider: env.EMAIL_PROVIDER,
    key: env.RESEND_API_KEY,
    from: env.OTP_FROM_EMAIL,
  };
  beforeAll(() => {
    env.EMAIL_PROVIDER = 'resend';
    env.RESEND_API_KEY = 'test-only';
    env.OTP_FROM_EMAIL = 'test@example.test';
  });
  afterAll(async () => {
    env.EMAIL_PROVIDER = previous.provider;
    env.RESEND_API_KEY = previous.key;
    env.OTP_FROM_EMAIL = previous.from;
    await prisma.user.deleteMany({ where: { email } });
    await prisma.signupEmailOtp.deleteMany({ where: { email } });
  });

  it('verifies before onboarding and permits only one account transaction per proof', async () => {
    const nonce = randomUUID();
    const code = '012345';
    await prisma.signupEmailOtp.create({
      data: {
        email,
        nonce,
        codeHash: createHmac('sha256', env.JWT_SECRET)
          .update(`signup-otp:${nonce}:${email}:${code}`)
          .digest('hex'),
        sentAt: new Date(),
        expiresAt: new Date(Date.now() + 300_000),
        attempts: 0,
      },
    });
    const proof = await verifySignupCode(email, code);
    expect(await prisma.user.count({ where: { email } })).toBe(0);
    const create = (role: 'PARENT' | 'STUDENT') =>
      withSignupEmail(
        email,
        undefined,
        (db, verifiedAt) =>
          db.user.create({
            data: {
              id: randomUUID(),
              email,
              role,
              name: 'OTP proof test',
              passwordHash: 'unused-test-only',
              emailVerifiedAt: verifiedAt,
            },
          }),
        undefined,
        proof.emailVerificationToken,
      );
    const outcomes = await Promise.allSettled([create('PARENT'), create('STUDENT')]);
    expect(outcomes.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(await prisma.user.count({ where: { email } })).toBe(1);
    expect(
      (await prisma.signupEmailOtp.findUniqueOrThrow({ where: { email } })).consumedAt,
    ).not.toBeNull();
  });
});
