import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

import { createApp } from '../../app.ts';
import { env } from '../../config/env.ts';
import { prisma } from '../../lib/prisma.ts';
import { withSignupEmail } from './email-otp.ts';
import { completeFirebaseSignupLink, sendFirebaseSignupLink } from './firebase-email.ts';
import {
  firebaseVerificationIdToken,
  firebaseVerificationIdentityReady,
  firebaseMailboxIsVerified,
} from './firebase-verification-identity.ts';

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
vi.mock('./firebase-verification-identity.ts', () => ({
  firebaseVerificationIdToken: vi.fn(),
  firebaseVerificationIdentityReady: vi.fn(),
  firebaseMailboxIsVerified: vi.fn(),
}));

const app = createApp();
const email = 'parent@example.test';
const nonce = '83cce8bc-0876-4818-84c7-7ec02e3565a7';
const proof = 'a055485a-2e41-4ecb-a319-51d44fcda6ce';
const previous = {
  provider: env.EMAIL_PROVIDER,
  mode: env.FIREBASE_EMAIL_MODE,
  key: env.FIREBASE_WEB_API_KEY,
  base: env.PUBLIC_BASE_URL,
};
const storedNonce = () =>
  'firebase-email:' +
  createHmac('sha256', env.JWT_SECRET)
    .update(`firebase-email-secret:${email}:${nonce}`)
    .digest('hex');
const hash = () =>
  createHmac('sha256', env.JWT_SECRET)
    .update(`signup-firebase:${storedNonce()}:${email}:${proof}`)
    .digest('hex');
const record = (extra = {}) => ({
  email,
  nonce: storedNonce(),
  codeHash: `firebase:verify-pending:${hash()}`,
  sentAt: new Date(),
  expiresAt: new Date(Date.now() + 60_000),
  attempts: 0,
  consumedAt: null,
  ...extra,
});

beforeEach(() => {
  vi.resetAllMocks();
  env.EMAIL_PROVIDER = 'firebase';
  env.FIREBASE_EMAIL_MODE = 'verification';
  env.FIREBASE_WEB_API_KEY = 'test-public-key';
  env.PUBLIC_BASE_URL = 'https://api.example.test';
  vi.mocked(firebaseVerificationIdentityReady).mockReturnValue(true);
  vi.mocked(firebaseVerificationIdToken).mockResolvedValue('server-only-identity-token');
  vi.mocked(firebaseMailboxIsVerified).mockResolvedValue(true);
});
afterEach(() => {
  env.EMAIL_PROVIDER = previous.provider;
  env.FIREBASE_EMAIL_MODE = previous.mode;
  env.FIREBASE_WEB_API_KEY = previous.key;
  env.PUBLIC_BASE_URL = previous.base;
  vi.unstubAllGlobals();
});

describe('Firebase normal verification emails (Spark 1000/day quota)', () => {
  it('fails closed when the server credential is missing', async () => {
    vi.mocked(firebaseVerificationIdentityReady).mockReturnValue(false);
    const policy = await request(app).get('/api/v1/auth/email-verification');
    expect(policy.body.data).toMatchObject({
      required: true,
      available: false,
      emailAction: 'verifyEmail',
    });
    await expect(sendFirebaseSignupLink(email)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
  });

  it('sends VERIFY_EMAIL and returns only an independent app proof', async () => {
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 0 });
    const send = vi.fn().mockResolvedValue(new Response(JSON.stringify({ email })));
    vi.stubGlobal('fetch', send);
    const result = await sendFirebaseSignupLink(email);
    expect(firebaseVerificationIdToken).toHaveBeenCalledExactlyOnceWith(email);
    const payload = JSON.parse(send.mock.calls[0]![1].body);
    expect(payload).toMatchObject({
      requestType: 'VERIFY_EMAIL',
      idToken: 'server-only-identity-token',
      canHandleCodeInApp: false,
    });
    expect(payload.requestType).not.toBe('EMAIL_SIGNIN');
    expect(payload.continueUrl).not.toContain(result.verificationToken);
    expect(JSON.stringify(result)).not.toContain('server-only');
    const emailSecret = new URL(payload.continueUrl).searchParams.get('challenge')!;
    const saved = vi.mocked(prisma.signupEmailOtp.create).mock.calls[0]![0].data;
    expect(saved.nonce).toBe(
      'firebase-email:' +
        createHmac('sha256', env.JWT_SECRET)
          .update(`firebase-email-secret:${email}:${emailSecret}`)
          .digest('hex'),
    );
    expect(JSON.stringify(saved)).not.toContain(emailSecret);
    expect(JSON.stringify(result)).not.toContain(emailSecret);
    expect(emailSecret).not.toBe(result.verificationToken);
    expect(vi.mocked(prisma.signupEmailOtp.create).mock.calls[0]![0].data.codeHash).toMatch(
      /^firebase:verify-pending:/,
    );
  });

  it('removes the undelivered challenge when server identity creation fails', async () => {
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(firebaseVerificationIdToken).mockRejectedValue(new Error('provider unavailable'));
    const send = vi.fn();
    vi.stubGlobal('fetch', send);
    await expect(sendFirebaseSignupLink(email)).rejects.toThrow('provider unavailable');
    expect(prisma.signupEmailOtp.deleteMany).toHaveBeenLastCalledWith({
      where: { email, nonce: expect.any(String) },
    });
    expect(send).not.toHaveBeenCalled();
  });

  it('does not trust an already-verified mailbox without consuming the new emailed action code', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    const create = vi.fn();
    await expect(withSignupEmail(email, undefined, create, proof)).rejects.toMatchObject({
      code: 'EMAIL_LINK_PENDING',
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('confirms an emailed secret plus the result of Firebase default verification', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 1 });
    const send = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ email, emailVerified: true })));
    vi.stubGlobal('fetch', send);
    await completeFirebaseSignupLink(email, nonce, undefined, 'verifyEmail');
    expect(firebaseMailboxIsVerified).toHaveBeenCalledExactlyOnceWith(email);
    expect(send).not.toHaveBeenCalled();
    expect(prisma.signupEmailOtp.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { codeHash: `firebase:verify-confirmed:${hash()}` } }),
    );
  });

  it('rejects a verified flag without the fresh email-only secret', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    for (const secret of [proof, storedNonce(), 'not-the-emailed-secret']) {
      await expect(
        completeFirebaseSignupLink(email, secret, undefined, 'verifyEmail'),
      ).rejects.toMatchObject({ code: 'EMAIL_LINK_INVALID' });
    }
    expect(firebaseMailboxIsVerified).not.toHaveBeenCalled();
    expect(prisma.signupEmailOtp.updateMany).not.toHaveBeenCalled();
  });

  it('rejects a valid email secret when Firebase has not verified the mailbox', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    vi.mocked(firebaseMailboxIsVerified).mockResolvedValue(false);
    await expect(
      completeFirebaseSignupLink(email, nonce, undefined, 'verifyEmail'),
    ).rejects.toMatchObject({ code: 'EMAIL_LINK_INVALID' });
    expect(prisma.signupEmailOtp.updateMany).not.toHaveBeenCalled();
  });

  it('rejects sign-in codes and old-flow proofs after selecting normal verification', async () => {
    const send = vi.fn();
    vi.stubGlobal('fetch', send);
    await expect(
      completeFirebaseSignupLink(email, nonce, 'old-code', 'signIn'),
    ).rejects.toMatchObject({ code: 'EMAIL_LINK_INVALID' });
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(
      record({ codeHash: `firebase:verified:${hash()}` }),
    );
    const create = vi.fn();
    await expect(withSignupEmail(email, undefined, create, proof)).rejects.toMatchObject({
      code: 'EMAIL_LINK_PENDING',
    });
    expect(create).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('consumes a normal-verification proof only once with account creation', async () => {
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(
      record({ codeHash: `firebase:verify-confirmed:${hash()}` }),
    );
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      if (typeof callback !== 'function') throw Error('Expected transaction');
      return callback(prisma);
    });
    vi.mocked(prisma.signupEmailOtp.updateMany)
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    const create = vi.fn().mockResolvedValue('created');
    expect(await withSignupEmail(email, undefined, create, proof)).toBe('created');
    await expect(withSignupEmail(email, undefined, create, proof)).rejects.toMatchObject({
      code: 'EMAIL_LINK_INVALID',
    });
    expect(create).toHaveBeenCalledExactlyOnceWith(prisma, expect.any(Date));
  });

  it('keeps GET inert and accepts normal-verification mode through the confirmation form', async () => {
    const send = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ email, emailVerified: true })));
    vi.stubGlobal('fetch', send);
    const page = await request(app)
      .get('/api/v1/auth/email-link/complete')
      .query({ challenge: nonce });
    expect(page.status).toBe(200);
    expect(page.text).toContain('name="mode" value="verifyEmail"');
    expect(send).not.toHaveBeenCalled();
    vi.mocked(prisma.signupEmailOtp.findUnique).mockResolvedValue(record());
    vi.mocked(prisma.signupEmailOtp.updateMany).mockResolvedValue({ count: 1 });
    const confirmed = await request(app)
      .post('/api/v1/auth/email-link/complete')
      .type('form')
      .send({ mode: 'verifyEmail', challenge: nonce, email });
    expect(confirmed.status).toBe(200);
    expect(confirmed.text).toContain('Email verified. Return');
  });

  it('keeps unrelated recovery actions on the fixed Firebase hosted handler', async () => {
    const page = await request(app).get('/api/v1/auth/email-link/complete').query({
      mode: 'resetPassword',
      oobCode: 'recovery-code',
      continueUrl: 'https://attacker.example/',
    });
    expect(page.status).toBe(303);
    const target = new URL(page.headers.location!);
    expect(target.origin).toBe(`https://${env.FIREBASE_PROJECT_ID}.firebaseapp.com`);
    expect(target.searchParams.get('mode')).toBe('resetPassword');
    expect(target.searchParams.has('continueUrl')).toBe(false);
  });
});
