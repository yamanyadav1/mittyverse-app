import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

import { createApp } from '../../app.ts';
import { env } from '../../config/env.ts';
import { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';
import { createChildSchema, registerSchema } from './auth.schema.ts';
import { withSignupEmail, sendSignupCode } from './email-otp.ts';
import {
  completeFirebaseSignupLink,
  firebaseLinkChallenge,
  sendFirebaseSignupLink,
} from './firebase-email.ts';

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
const nonce = '83cce8bc-0876-4818-84c7-7ec02e3565a7';
const token = 'a055485a-2e41-4ecb-a319-51d44fcda6ce';
const original = {
  provider: env.EMAIL_PROVIDER,
  key: env.FIREBASE_WEB_API_KEY,
  base: env.PUBLIC_BASE_URL,
  mode: env.NODE_ENV,
};
const hash = () =>
  createHmac('sha256', env.JWT_SECRET)
    .update(`signup-firebase:${nonce}:${email}:${token}`)
    .digest('hex');
const record = (extra = {}) => ({
  email,
  nonce,
  codeHash: `firebase:pending:${hash()}`,
  sentAt: new Date(),
  expiresAt: new Date(Date.now() + 60_000),
  attempts: 0,
  consumedAt: null,
  ...extra,
});

beforeEach(() => {
  vi.resetAllMocks();
  env.EMAIL_PROVIDER = 'firebase';
  env.FIREBASE_WEB_API_KEY = 'test-public-firebase-key';
  env.PUBLIC_BASE_URL = 'https://mittyverse-api.example.test';
  env.NODE_ENV = 'production';
});
afterEach(() => {
  env.EMAIL_PROVIDER = original.provider;
  env.FIREBASE_WEB_API_KEY = original.key;
  env.PUBLIC_BASE_URL = original.base;
  env.NODE_ENV = original.mode;
  vi.unstubAllGlobals();
});

describe('Firebase signup email links', () => {
  it('fails closed without a key or with a production HTTP callback', async () => {
    const create = vi.fn();
    env.FIREBASE_WEB_API_KEY = undefined;
    expect((await request(app).get('/api/v1/auth/email-verification')).body.data).toEqual({
      required: true,
      available: false,
      method: 'firebase_link',
    });
    await expect(withSignupEmail(email, '123456', create, token)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
    env.FIREBASE_WEB_API_KEY = 'test';
    env.PUBLIC_BASE_URL = 'http://example.test';
    await expect(sendFirebaseSignupLink(email)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('sends through Firebase with a hashed app proof absent from the email URL', async () => {
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 0 });
    const send = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', send);
    const result = await sendFirebaseSignupLink(email);
    expect(result).toMatchObject({ expiresAfterSeconds: 900, resendAfterSeconds: 60 });
    expect(result.verificationToken).toMatch(/^[\da-f-]{36}$/);
    const payload = JSON.parse(send.mock.calls[0]![1].body);
    expect(send.mock.calls[0]![0]).toContain('accounts:sendOobCode?key=');
    expect(payload).toMatchObject({ requestType: 'EMAIL_SIGNIN', email, canHandleCodeInApp: true });
    expect(payload.continueUrl).not.toContain(result.verificationToken);
    expect(payload.continueUrl).not.toContain(encodeURIComponent(email));
    const saved = vi.mocked(prisma.signupEmailOtp.create).mock.calls[0]![0].data;
    expect(saved.codeHash).toMatch(/^firebase:pending:[\da-f]{64}$/);
    expect(new Date(saved.expiresAt).getTime() - new Date(saved.sentAt).getTime()).toBe(900_000);
  });

  it('does not bypass resend cooldown or leave a failed-send challenge', async () => {
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 0 });
    vi.mocked(prisma.signupEmailOtp.create).mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    const send = vi.fn().mockResolvedValue(new Response('{}', { status: 403 }));
    vi.stubGlobal('fetch', send);
    await expect(sendFirebaseSignupLink(email)).rejects.toMatchObject({
      code: 'EMAIL_OTP_COOLDOWN',
    });
    expect(send).not.toHaveBeenCalled();
    await expect(sendFirebaseSignupLink(email)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
    expect(prisma.signupEmailOtp.deleteMany).toHaveBeenLastCalledWith({
      where: { email, nonce: expect.any(String) },
    });
  });

  it('requires Firebase to validate the code for the same email before marking verified', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 1 });
    const send = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ email, localId: 'firebase-user', idToken: 'server-only-token' }),
        ),
      );
    vi.stubGlobal('fetch', send);
    await completeFirebaseSignupLink(email, nonce, 'firebase-action-code');
    expect(JSON.parse(send.mock.calls[0]![1].body)).toEqual({
      email,
      oobCode: 'firebase-action-code',
    });
    expect(prisma.signupEmailOtp.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { codeHash: `firebase:verified:${hash()}` } }),
    );
  });

  it('rejects expired/resend-invalidated sessions, wrong emails and invalid Firebase action codes', async () => {
    const send = vi.fn();
    vi.stubGlobal('fetch', send);
    for (const data of [
      record({ expiresAt: new Date(0) }),
      record({ nonce: 'new-nonce' }),
      record({ consumedAt: new Date() }),
    ]) {
      vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValueOnce(data);
      await expect(completeFirebaseSignupLink(email, nonce, 'bad')).rejects.toMatchObject({
        code: 'EMAIL_LINK_INVALID',
      });
    }
    expect(send).not.toHaveBeenCalled();
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    send.mockResolvedValueOnce(new Response('{}', { status: 400 }));
    await expect(completeFirebaseSignupLink(email, nonce, 'bad')).rejects.toMatchObject({
      code: 'EMAIL_LINK_INVALID',
    });
    send.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ email: 'other@example.test', localId: 'user', idToken: 'token' }),
      ),
    );
    await expect(completeFirebaseSignupLink(email, nonce, 'bad')).rejects.toMatchObject({
      code: 'EMAIL_LINK_INVALID',
    });
    expect(prisma.signupEmailOtp.updateMany).not.toHaveBeenCalled();
  });

  it('blocks unverified sessions, wrong app proofs, missing proofs, and old OTP bypasses', async () => {
    const create = vi.fn();
    await expect(sendSignupCode(email)).rejects.toMatchObject({ code: 'EMAIL_LINK_REQUIRED' });
    await expect(withSignupEmail(email, '123456', create)).rejects.toMatchObject({
      code: 'EMAIL_LINK_REQUIRED',
    });
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    await expect(withSignupEmail(email, undefined, create, token)).rejects.toMatchObject({
      code: 'EMAIL_LINK_PENDING',
    });
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(
      record({ codeHash: `firebase:verified:${hash()}` }),
    );
    await expect(withSignupEmail(email, undefined, create, nonce)).rejects.toMatchObject({
      code: 'EMAIL_LINK_PENDING',
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('consumes a verified proof atomically with account creation and rejects replay', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(
      record({ codeHash: `firebase:verified:${hash()}` }),
    );
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      if (typeof callback !== 'function') throw Error('Expected transaction');
      return callback(prisma);
    });
    vi.mocked(prisma.signupEmailOtp.updateMany)
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    const create = vi.fn().mockResolvedValue('created');
    expect(await withSignupEmail(email, undefined, create, token)).toBe('created');
    await expect(withSignupEmail(email, undefined, create, token)).rejects.toMatchObject({
      code: 'EMAIL_LINK_INVALID',
    });
    expect(create).toHaveBeenCalledExactlyOnceWith(prisma, expect.any(Date));
  });

  it('never verifies on GET and requires an explicit form confirmation with email', async () => {
    const send = vi.fn();
    vi.stubGlobal('fetch', send);
    const page = await request(app)
      .get('/api/v1/auth/email-link/complete')
      .query({ mode: 'signIn', oobCode: 'code', challenge: nonce });
    expect(page.status).toBe(200);
    expect(page.headers['referrer-policy']).toBe('no-referrer');
    expect(page.text).toContain('method="post"');
    expect(page.text).toContain('name="email"');
    expect(page.text).not.toContain('<script');
    expect(send).not.toHaveBeenCalled();
    expect(prisma.signupEmailOtp.updateMany).not.toHaveBeenCalled();
  });

  it('confirms through POST without exposing Firebase tokens or creating an LMS session', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 1 });
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({
              email,
              localId: 'firebase-user',
              idToken: 'server-only-token',
              refreshToken: 'private-refresh-token',
            }),
          ),
        ),
    );
    const page = await request(app)
      .post('/api/v1/auth/email-link/complete')
      .type('form')
      .send({ email, challenge: nonce, oobCode: 'firebase-code' });
    expect(page.status).toBe(200);
    expect(page.text).toContain('Email verified. Return to the Mittyverse app');
    expect(page.text).not.toContain('server-only-token');
    expect(page.text).not.toContain('private-refresh-token');
    expect(page.headers['set-cookie']).toBeUndefined();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects foreign continue URLs and accepts proofs for parent/student/child schemas', () => {
    expect(() =>
      firebaseLinkChallenge({ continueUrl: 'https://attacker.test/?challenge=' + nonce }),
    ).toThrow();
    expect(
      firebaseLinkChallenge({
        continueUrl: `${env.PUBLIC_BASE_URL}/api/v1/auth/email-link/complete?challenge=${nonce}`,
      }),
    ).toBe(nonce);
    const account = {
      name: 'Student',
      email,
      password: 'Test-account-123!',
      firebaseEmailToken: token,
    };
    expect(registerSchema.parse({ ...account, role: 'PARENT' }).firebaseEmailToken).toBe(token);
    expect(
      registerSchema.parse({
        ...account,
        role: 'STUDENT',
        onboarding: { dateOfBirth: '2000-01-01' },
      }).firebaseEmailToken,
    ).toBe(token);
    expect(
      createChildSchema.parse({ ...account, dateOfBirth: '2020-01-01' }).firebaseEmailToken,
    ).toBe(token);
  });
});
