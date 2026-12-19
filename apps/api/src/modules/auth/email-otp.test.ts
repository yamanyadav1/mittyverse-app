import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

import { createApp } from '../../app.ts';
import { env } from '../../config/env.ts';
import { prisma } from '../../lib/prisma.ts';
import { sendSignupCode, withSignupEmail } from './email-otp.ts';

vi.mock('../../lib/prisma.ts', () => ({
  prisma: {
    signupEmailOtp: {
      create: vi.fn(),
      deleteMany: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

const app = createApp();
const email = 'student@example.test';
const nonce = 'test-nonce';
const code = '012345';
const previousKey = env.RESEND_API_KEY;
const previousFrom = env.OTP_FROM_EMAIL;
const previousNodeEnv = env.NODE_ENV;

const record = (extra = {}) => ({
  email,
  nonce,
  codeHash: createHmac('sha256', env.JWT_SECRET)
    .update(`signup-otp:${nonce}:${email}:${code}`)
    .digest('hex'),
  sentAt: new Date(),
  expiresAt: new Date(Date.now() + 60_000),
  attempts: 0,
  consumedAt: null,
  ...extra,
});

beforeEach(() => {
  vi.resetAllMocks();
  env.RESEND_API_KEY = 'test-key';
  env.OTP_FROM_EMAIL = 'accounts@example.test';
});

afterEach(() => {
  env.NODE_ENV = previousNodeEnv;
  env.RESEND_API_KEY = previousKey;
  env.OTP_FROM_EMAIL = previousFrom;
  vi.unstubAllGlobals();
});

describe('Signup email verification', () => {
  it('blocks production signup when email credentials are missing', async () => {
    env.NODE_ENV = 'production';
    env.RESEND_API_KEY = undefined;
    const create = vi.fn();
    const policy = await request(app).get('/api/v1/auth/email-verification');
    expect(policy.body.data).toEqual({ required: true, available: false });
    await expect(withSignupEmail(email, undefined, create)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
    expect(create).not.toHaveBeenCalled();
  });
  it('exposes whether OTP is required without sending an email', async () => {
    const url = '/api/v1/auth/email-verification';
    expect((await request(app).get(url)).body.data.required).toBe(true);
    env.RESEND_API_KEY = undefined;
    expect((await request(app).get(url)).body.data.required).toBe(false);
  });

  it('sends a six-digit code and stores only its hash for ten minutes', async () => {
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 0 });
    const send = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', send);
    expect(await sendSignupCode(email)).toEqual({
      expiresAfterSeconds: 600,
      resendAfterSeconds: 60,
    });
    const message = JSON.parse(send.mock.calls[0]![1].body);
    expect(message.to).toEqual([email]);
    const sent = /code is (\d{6})\./.exec(message.text)?.[1];
    expect(sent).toHaveLength(6);
    const saved = vi.mocked(prisma.signupEmailOtp.create).mock.calls[0]![0].data;
    expect(saved.codeHash).toHaveLength(64);
    expect(saved.codeHash).not.toBe(sent);
    expect(new Date(saved.expiresAt).getTime() - new Date(saved.sentAt).getTime()).toBe(600_000);
  });

  it('blocks missing, expired, consumed, and exhausted codes before account creation', async () => {
    const create = vi.fn();
    await expect(withSignupEmail(email, undefined, create)).rejects.toMatchObject({
      code: 'EMAIL_OTP_REQUIRED',
    });
    for (const invalid of [
      record({ expiresAt: new Date(0) }),
      record({ consumedAt: new Date() }),
      record({ attempts: 5 }),
    ]) {
      vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValueOnce(invalid);
      await expect(withSignupEmail(email, code, create)).rejects.toMatchObject({
        code: 'EMAIL_OTP_INVALID',
      });
    }
    expect(create).not.toHaveBeenCalled();
  });

  it('counts an incorrect attempt without creating an account', async () => {
    const create = vi.fn();
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    await expect(withSignupEmail(email, '999999', create)).rejects.toMatchObject({
      code: 'EMAIL_OTP_INVALID',
    });
    expect(prisma.signupEmailOtp.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { attempts: { increment: 1 } } }),
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('consumes a correct code in the account creation transaction only once', async () => {
    const create = vi.fn().mockResolvedValue('created');
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      if (typeof callback !== 'function') throw new Error('Expected interactive transaction');
      return callback(prisma);
    });
    vi.mocked(prisma.signupEmailOtp.updateMany)
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    expect(await withSignupEmail(email, code, create)).toBe('created');
    await expect(withSignupEmail(email, code, create)).rejects.toMatchObject({
      code: 'EMAIL_OTP_INVALID',
    });
    expect(create).toHaveBeenCalledExactlyOnceWith(prisma, expect.any(Date));
  });
});
