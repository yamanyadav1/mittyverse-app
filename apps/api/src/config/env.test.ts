import { expect, it } from 'vitest';
import { envSchema } from './env.ts';

const production = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb+srv://example.test/mittyverse',
  JWT_SECRET: 'test-only-secret-with-at-least-32-characters',
  MENTOR_INVITE_CODE: 'test-invite',
  PUBLIC_BASE_URL: 'https://example.test',
};

it('accepts production HTTPS and MongoDB default TLS verification', () => {
  expect(envSchema.safeParse(production).success).toBe(true);
});

it('rejects production HTTP media and email callback URLs', () => {
  expect(
    envSchema.safeParse({ ...production, PUBLIC_BASE_URL: 'http://example.test' }).success,
  ).toBe(false);
});

it.each([
  'tls=false',
  'ssl=false',
  'tlsInsecure=true',
  'tlsAllowInvalidCertificates=true',
  'tlsAllowInvalidHostnames=TRUE',
])('rejects insecure production MongoDB option %s', (option) => {
  expect(
    envSchema.safeParse({ ...production, MONGODB_URI: production.MONGODB_URI + '?' + option })
      .success,
  ).toBe(false);
});

it('allows HTTP development environments', () => {
  expect(
    envSchema.safeParse({
      ...production,
      NODE_ENV: 'development',
      PUBLIC_BASE_URL: 'http://localhost:4000',
    }).success,
  ).toBe(true);
});
