import { describe, expect, it } from 'vitest';
import { demoPassword } from './demo-guard.ts';

const valid = {
  NODE_ENV: 'development',
  ALLOW_DEMO_SEED: '1',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/mittyverse_demo?replicaSet=rs0',
  DEMO_PASSWORD: 'LocalFixture!4826',
};

describe('demo seeding safety', () => {
  it.each(['localhost', '127.0.0.1', '[::1]'])(
    'accepts an explicit disposable local database on %s',
    (host) => {
      expect(
        demoPassword({ ...valid, MONGODB_URI: `mongodb://${host}:27017/mittyverse_demo` }),
      ).toBe(valid.DEMO_PASSWORD);
    },
  );
  it.each([
    { NODE_ENV: 'production' },
    { NODE_ENV: undefined },
    { ALLOW_DEMO_SEED: undefined },
    { MONGODB_URI: 'mongodb+srv://user:NeverPrintThis@cluster.example/mittyverse_demo' },
    { MONGODB_URI: 'mongodb://remote.example/mittyverse_demo' },
    { MONGODB_URI: 'mongodb://localhost.evil.example/mittyverse_demo' },
    { MONGODB_URI: 'mongodb://127.0.0.1/mittyverse' },
    { MONGODB_URI: 'mongodb://127.0.0.1/mittyverse_migration_test' },
    { MONGODB_URI: 'invalid-private-URI' },
    { DEMO_PASSWORD: undefined },
    { DEMO_PASSWORD: 'weak' },
  ])('refuses unsafe seed configuration without exposing secrets: %j', (override) => {
    expect(() => demoPassword({ ...valid, ...override })).toThrow();
    try {
      demoPassword({ ...valid, ...override });
    } catch (error) {
      expect(String(error)).not.toContain('NeverPrintThis');
      expect(String(error)).not.toContain('invalid-private-URI');
    }
  });
});
