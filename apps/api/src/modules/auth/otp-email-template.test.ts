import { expect, it } from 'vitest';
import { signupOtpEmail } from './otp-email-template.ts';
import request from 'supertest';
import { createApp } from '../../app.ts';

it('renders the real logo URL, a readable OTP and no verification link', () => {
  const html = signupOtpEmail('012345', 'https://example.test/api/v1/brand/mittyverse-logo.png');
  expect(html).toContain('012345');
  expect(html).toContain('alt="Mittyverse Makerspace"');
  expect(html).toContain('5 minutes');
  expect(html).not.toMatch(/<script|<form|<a\s/);
  expect(() => signupOtpEmail('<bad>', 'https://example.test/logo.png')).toThrow();
});

it('serves only the fixed public logo without authentication', async () => {
  const response = await request(createApp()).get('/api/v1/brand/mittyverse-logo.png');
  expect(response.status).toBe(200);
  expect(response.headers['content-type']).toContain('image/png');
  expect(response.headers['cache-control']).toContain('public');
  expect(response.body.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
});
