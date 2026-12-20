import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import jwt from 'jsonwebtoken';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '../../config/env.ts';
import {
  firebaseVerificationIdentityReady,
  firebaseVerificationIdToken,
  firebaseMailboxIsVerified,
} from './firebase-verification-identity.ts';

vi.mock('node:fs', () => ({ readFileSync: vi.fn() }));
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const email = 'parent@example.test';
const clientEmail = 'verification@test-firebase-project.iam.gserviceaccount.com';
const account = {
  type: 'service_account',
  project_id: 'test-firebase-project',
  client_email: clientEmail,
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
  private_key_id: 'test-key-id',
};
const original = {
  path: env.FIREBASE_SERVICE_ACCOUNT_FILE,
  project: env.FIREBASE_PROJECT_ID,
  key: env.FIREBASE_WEB_API_KEY,
};
let sequence = 0;
beforeEach(() => {
  vi.resetAllMocks();
  env.FIREBASE_SERVICE_ACCOUNT_FILE = `/test-only/credential-${++sequence}.json`;
  env.FIREBASE_PROJECT_ID = account.project_id;
  env.FIREBASE_WEB_API_KEY = 'public-client-key';
  vi.mocked(readFileSync).mockReturnValue(JSON.stringify(account));
});
afterEach(() => {
  env.FIREBASE_SERVICE_ACCOUNT_FILE = original.path;
  env.FIREBASE_PROJECT_ID = original.project;
  env.FIREBASE_WEB_API_KEY = original.key;
  vi.unstubAllGlobals();
});
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('Server-only Firebase verification identity', () => {
  it('rejects missing, malformed and wrong-project service credentials', async () => {
    env.FIREBASE_SERVICE_ACCOUNT_FILE = undefined;
    expect(firebaseVerificationIdentityReady()).toBe(false);
    await expect(firebaseVerificationIdToken(email)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
    env.FIREBASE_SERVICE_ACCOUNT_FILE = '/test-only/malformed.json';
    vi.mocked(readFileSync).mockReturnValue('not json');
    expect(firebaseVerificationIdentityReady()).toBe(false);
    vi.mocked(readFileSync).mockReturnValue(
      JSON.stringify({ ...account, project_id: 'wrong-project' }),
    );
    expect(firebaseVerificationIdentityReady()).toBe(false);
  });

  it('uses documented OAuth/custom-token claims, reuses an identity, and never copies LMS passwords', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce(response({ access_token: 'oauth-secret', expires_in: 3600 }))
      .mockResolvedValueOnce(response({ users: [{ localId: 'mailbox-uid', email }] }))
      .mockResolvedValueOnce(response({ idToken: 'server-only-id-token', expiresIn: '3600' }))
      .mockResolvedValueOnce(response({ users: [{ localId: 'mailbox-uid', email }] }));
    vi.stubGlobal('fetch', send);
    expect(await firebaseVerificationIdToken(email)).toBe('server-only-id-token');
    const assertion = new URLSearchParams(send.mock.calls[0]![1].body).get('assertion')!;
    const oauthClaims = jwt.verify(assertion, publicKey, {
      algorithms: ['RS256'],
      audience: 'https://oauth2.googleapis.com/token',
      issuer: clientEmail,
    }) as jwt.JwtPayload;
    expect(oauthClaims.scope).toBe('https://www.googleapis.com/auth/identitytoolkit');
    const custom = JSON.parse(send.mock.calls[2]![1].body);
    const claims = jwt.verify(custom.token, publicKey, {
      algorithms: ['RS256'],
      issuer: clientEmail,
      subject: clientEmail,
      audience:
        'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
    }) as jwt.JwtPayload;
    expect(claims.uid).toBe('mailbox-uid');
    expect(claims.exp! - claims.iat!).toBe(300);
    expect(JSON.stringify(send.mock.calls)).not.toContain('password');
    expect(send).toHaveBeenCalledTimes(4);
  });

  it('creates only a mailbox identity when none exists, preserving verification until the real code is clicked', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce(response({ access_token: 'oauth', expires_in: 3600 }))
      .mockResolvedValueOnce(response({ users: [] }))
      .mockResolvedValueOnce(response({ email, localId: 'new-uid' }))
      .mockResolvedValueOnce(response({ idToken: 'server-token' }))
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'new-uid' }] }));
    vi.stubGlobal('fetch', send);
    await firebaseVerificationIdToken(email);
    expect(send.mock.calls[2]![0]).toContain('accounts:signUp?key=');
    expect(JSON.parse(send.mock.calls[2]![1].body)).toEqual({ email });
    expect(send.mock.calls[2]![1].headers.Authorization).toBe('Bearer oauth');
    expect(JSON.stringify(send.mock.calls)).not.toContain('emailVerified');
  });

  it('caches OAuth tokens but keeps mailbox identities scoped to each request', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce(response({ access_token: 'oauth', expires_in: 3600 }))
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'uid' }] }))
      .mockResolvedValueOnce(response({ idToken: 'token-1' }))
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'uid' }] }))
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'uid' }] }))
      .mockResolvedValueOnce(response({ idToken: 'token-2' }))
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'uid' }] }));
    vi.stubGlobal('fetch', send);
    expect(await firebaseVerificationIdToken(email)).toBe('token-1');
    expect(await firebaseVerificationIdToken(email)).toBe('token-2');
    expect(
      send.mock.calls.filter((call) => call[0] === 'https://oauth2.googleapis.com/token'),
    ).toHaveLength(1);
  });

  it('does not re-enable disabled users or accept a mismatched mailbox or token UID', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce(response({ access_token: 'oauth', expires_in: 3600 }))
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'uid', disabled: true }] }));
    vi.stubGlobal('fetch', send);
    await expect(firebaseVerificationIdToken(email)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
    send.mockResolvedValueOnce(
      response({ users: [{ email: 'other@example.test', localId: 'uid' }] }),
    );
    await expect(firebaseVerificationIdToken(email)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
    send
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'uid' }] }))
      .mockResolvedValueOnce(response({ idToken: 'token' }))
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'wrong-uid' }] }));
    await expect(firebaseVerificationIdToken(email)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
  });

  it('returns sanitized errors on provider/network failures', async () => {
    const send = vi.fn().mockRejectedValue(new Error('private credential value'));
    vi.stubGlobal('fetch', send);
    await expect(firebaseVerificationIdToken(email)).rejects.toMatchObject({
      code: 'EMAIL_OTP_UNAVAILABLE',
    });
  });

  it('reads verified status without modifying flags, credentials or disabled users', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce(response({ access_token: 'oauth', expires_in: 3600 }))
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'uid', emailVerified: true }] }))
      .mockResolvedValueOnce(response({ users: [{ email, localId: 'uid', emailVerified: false }] }))
      .mockResolvedValueOnce(
        response({ users: [{ email, localId: 'uid', emailVerified: true, disabled: true }] }),
      )
      .mockResolvedValueOnce(
        response({ users: [{ email: 'other@example.test', localId: 'uid', emailVerified: true }] }),
      );
    vi.stubGlobal('fetch', send);
    expect(await firebaseMailboxIsVerified(email)).toBe(true);
    expect(await firebaseMailboxIsVerified(email)).toBe(false);
    expect(await firebaseMailboxIsVerified(email)).toBe(false);
    expect(await firebaseMailboxIsVerified(email)).toBe(false);
    expect(send.mock.calls.slice(1).every((call) => call[0].endsWith('accounts:lookup'))).toBe(
      true,
    );
    expect(JSON.stringify(send.mock.calls)).not.toContain('emailVerified');
  });
});
