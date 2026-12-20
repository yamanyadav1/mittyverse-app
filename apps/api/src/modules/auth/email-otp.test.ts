import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

import { createApp } from '../../app.ts';
import { env } from '../../config/env.ts';
import { prisma } from '../../lib/prisma.ts';
import { sendSignupCode, verifySignupCode, withSignupEmail } from './email-otp.ts';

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
const previousProvider = env.EMAIL_PROVIDER;
const previousBrevoKey = env.BREVO_API_KEY;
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
  env.EMAIL_PROVIDER = 'resend';
  env.BREVO_API_KEY = undefined;
  env.RESEND_API_KEY = 'test-key';
  env.OTP_FROM_EMAIL = 'accounts@example.test';
});

afterEach(() => {
  env.EMAIL_PROVIDER = previousProvider;
  env.BREVO_API_KEY = previousBrevoKey;
  env.NODE_ENV = previousNodeEnv;
  env.RESEND_API_KEY = previousKey;
  env.OTP_FROM_EMAIL = previousFrom;
  vi.unstubAllGlobals();
});

describe('Signup email verification', () => {
  it('sends through Brevo only when the selected provider is configured', async () => {
    env.EMAIL_PROVIDER = 'brevo';
    env.BREVO_API_KEY = 'test-brevo-key';
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 0 });
    const send = vi.fn().mockResolvedValue(new Response('{"messageId":"test"}', { status: 201 }));
    vi.stubGlobal('fetch', send);
    await expect(sendSignupCode(email)).resolves.toEqual({
      expiresAfterSeconds: 300,
      resendAfterSeconds: 60,
    });
    expect(send.mock.calls[0]![0]).toBe('https://api.brevo.com/v3/smtp/email');
    const request = send.mock.calls[0]![1];
    expect(request.headers['api-key']).toBe('test-brevo-key');
    expect(request.headers.Authorization).toBeUndefined();
    const message = JSON.parse(request.body);
    expect(message.sender.email).toBe(env.OTP_FROM_EMAIL);
    expect(message.to).toEqual([{ email }]);
    expect(message.textContent).toMatch(/code is \d{6}\. It expires in 5 minutes/);
    expect(message.sender.name).toBe('Mittyverse Makerspace');
    expect(message.htmlContent).toContain('/api/v1/brand/mittyverse-logo.png');
    expect(message.htmlContent).toContain('EMAIL VERIFICATION');
    expect(message.htmlContent).not.toContain('/email-link/');
    env.BREVO_API_KEY = undefined;
    await expect(sendSignupCode(email)).rejects.toMatchObject({ code: 'EMAIL_OTP_UNAVAILABLE' });
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('removes an undelivered challenge so the user can retry after provider failure', async () => {
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 0 });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 403 })));
    await expect(sendSignupCode(email)).rejects.toMatchObject({ code: 'EMAIL_OTP_UNAVAILABLE' });
    expect(prisma.signupEmailOtp.deleteMany).toHaveBeenLastCalledWith({
      where: { email, nonce: expect.any(String) },
    });
  });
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

  it('sends a six-digit code and stores only its hash for five minutes', async () => {
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 0 });
    const send = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', send);
    expect(await sendSignupCode(email)).toEqual({
      expiresAfterSeconds: 300,
      resendAfterSeconds: 60,
    });
    const message = JSON.parse(send.mock.calls[0]![1].body);
    expect(message.to).toEqual([email]);
    const sent = /code is (\d{6})\./.exec(message.text)?.[1];
    expect(sent).toHaveLength(6);
    const saved = vi.mocked(prisma.signupEmailOtp.create).mock.calls[0]![0].data;
    expect(saved.codeHash).toHaveLength(64);
    expect(saved.codeHash).not.toBe(sent);
    expect(new Date(saved.expiresAt).getTime() - new Date(saved.sentAt).getTime()).toBe(300_000);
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

  it('rejects a leftover Firebase challenge safely after switching back to OTP', async () => {
    const create = vi.fn();
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(
      record({ codeHash: 'firebase:verified:previous-link-proof' }),
    );
    await expect(withSignupEmail(email, code, create)).rejects.toMatchObject({
      code: 'EMAIL_OTP_INVALID',
    });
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

  it('exchanges an OTP for a hashed, expiring signup proof without creating an account', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      if (typeof callback !== 'function') throw new Error('Expected interactive transaction');
      return callback(prisma);
    });
    const verified = await verifySignupCode(email, code);
    expect(verified.expiresAfterSeconds).toBe(1800);
    expect(verified.emailVerificationToken).toMatch(/^[\da-f-]{36}$/);
    const saved = vi.mocked(prisma.signupEmailOtp.updateMany).mock.calls[1]![0].data!;
    expect(saved.codeHash).toMatch(/^otp-verified:[\da-f]{64}$/);
    expect(JSON.stringify(saved)).not.toContain(verified.emailVerificationToken);
    expect(JSON.stringify(verified)).not.toContain(code);

    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record(saved));
    const create = vi.fn().mockResolvedValue('created');
    expect(
      await withSignupEmail(email, undefined, create, undefined, verified.emailVerificationToken),
    ).toBe('created');
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 0 });
    await expect(
      withSignupEmail(email, undefined, create, undefined, verified.emailVerificationToken),
    ).rejects.toMatchObject({ code: 'EMAIL_OTP_INVALID' });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('cannot exchange a code without an OTP sender configured', async () => {
    env.RESEND_API_KEY = undefined;
    env.NODE_ENV = 'development';
    await expect(verifySignupCode(email, code)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
    expect(prisma.signupEmailOtp.updateMany).not.toHaveBeenCalled();
  });

  it('does not accept a raw OTP or Firebase proof as an early-verification ticket', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    const create = vi.fn();
    await expect(
      withSignupEmail(email, undefined, create, undefined, 'fake-ticket'),
    ).rejects.toMatchObject({ code: 'EMAIL_OTP_INVALID' });
    expect(create).not.toHaveBeenCalled();
  });

  it('binds onboarding tickets to the email and rejects expired or consumed tickets', async () => {
    const ticket = '00000000-0000-4000-8000-000000000000';
    const verified = record({
      codeHash:
        'otp-verified:' +
        createHmac('sha256', env.JWT_SECRET)
          .update(`signup-verified-email:${nonce}:${email}:${ticket}`)
          .digest('hex'),
    });
    const create = vi.fn();
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(verified);
    await expect(
      withSignupEmail('other@example.test', undefined, create, undefined, ticket),
    ).rejects.toMatchObject({ code: 'EMAIL_OTP_INVALID' });
    for (const extra of [{ expiresAt: new Date(0) }, { consumedAt: new Date() }, { attempts: 5 }]) {
      vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue({ ...verified, ...extra });
      await expect(
        withSignupEmail(email, undefined, create, undefined, ticket),
      ).rejects.toMatchObject({ code: 'EMAIL_OTP_INVALID' });
    }
    expect(create).not.toHaveBeenCalled();
  });
});
