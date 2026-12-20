import { expect, it } from 'vitest';
import { firebaseEmailPage } from './firebase-email-page.ts';

it('brands the confirmation form without scripts or external assets', () => {
  const html = firebaseEmailPage({ challenge: 'test-challenge', mode: 'verifyEmail' });
  expect(html).toContain('Mittyverse Makerspace');
  expect(html).toContain('Confirm your email');
  expect(html).toContain('method="post"');
  expect(html).toContain('name="challenge" value="test-challenge"');
  expect(html).not.toContain('<script');
  expect(html).not.toMatch(/(?:src|href)="https?:/);
});

it('renders distinct success and recoverable error states', () => {
  expect(firebaseEmailPage(undefined, 'Email verified. Return to the Mittyverse app.')).toContain(
    'You can close this tab',
  );
  expect(firebaseEmailPage(undefined, 'This link expired.')).toContain('Request a fresh link');
});

it('escapes challenge values and error messages', () => {
  const html = firebaseEmailPage(
    { challenge: '"><script>alert(1)</script>', mode: 'verifyEmail' },
    '<img src=x onerror=alert(1)>',
  );
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('<img src=x');
  expect(html).toContain('&lt;img');
  expect(html).toContain('&quot;&gt;&lt;script&gt;');
});
