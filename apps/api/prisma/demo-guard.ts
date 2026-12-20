import { strongPassword } from '../src/lib/password-policy.ts';

/** Prevent demo scripts from targeting live data or creating default-password accounts. */
export function demoPassword(environment: Record<string, string | undefined> = process.env) {
  if (
    !['development', 'test'].includes(environment.NODE_ENV ?? '') ||
    environment.ALLOW_DEMO_SEED !== '1'
  ) {
    throw new Error('Demo seeding requires development/test mode and ALLOW_DEMO_SEED=1');
  }
  let target: URL;
  try {
    target = new URL(environment.MONGODB_URI ?? '');
  } catch {
    throw new Error('Demo seeding requires an explicit local demo database URI');
  }
  if (
    target.protocol !== 'mongodb:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
    !/^\/mittyverse_(demo|test|development)$/.test(target.pathname)
  ) {
    throw new Error(
      'Demo seeding is limited to loopback mittyverse_demo/test/development databases',
    );
  }
  const password = strongPassword.safeParse(environment.DEMO_PASSWORD);
  if (!password.success) {
    throw new Error('Set a private DEMO_PASSWORD that meets the application password policy');
  }
  return password.data;
}
