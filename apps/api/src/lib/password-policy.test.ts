import { expect, it } from 'vitest';
import { strongPassword } from './password-policy.ts';
import { createChildSchema, loginSchema, registerSchema } from '../modules/auth/auth.schema.ts';

it.each([
  'abcdefghijklm',
  'Abcdefghijkl',
  'Abcdefghijk1',
  'ABCDEF12345!',
  'Short1!',
  'Password123456!',
  'Mittyverse123!',
])('rejects weak new password %s', (password) => {
  expect(strongPassword.safeParse(password).success).toBe(false);
  expect(
    registerSchema.safeParse({
      name: 'Test Parent',
      email: 'parent@example.test',
      password,
      role: 'PARENT',
    }).success,
  ).toBe(false);
  expect(
    createChildSchema.safeParse({
      name: 'Test Child',
      email: 'child@example.test',
      password,
      dateOfBirth: '2020-01-01',
    }).success,
  ).toBe(false);
});

it('accepts a strong password and enforces the bcrypt byte limit', () => {
  expect(strongPassword.safeParse('Orbit-Maker-739!').success).toBe(true);
  expect(strongPassword.safeParse('Aa1!' + '😀'.repeat(18)).success).toBe(false);
});

it('keeps existing shorter login passwords compatible', () => {
  expect(
    loginSchema.safeParse({
      email: 'existing@example.test',
      password: 'old-password',
      role: 'PARENT',
    }).success,
  ).toBe(true);
});
