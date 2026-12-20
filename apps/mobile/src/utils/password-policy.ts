import { z } from 'zod';

export const passwordRequirements = [
  { label: '12 or more characters', check: (value: string) => value.length >= 12 },
  {
    label: 'Uppercase and lowercase letters',
    check: (value: string) => /[A-Z]/.test(value) && /[a-z]/.test(value),
  },
  { label: 'At least one number', check: (value: string) => /[0-9]/.test(value) },
  {
    label: 'At least one symbol (! @ # …)',
    check: (value: string) => /[^A-Za-z0-9\s]/u.test(value),
  },
];

// Counts UTF-8 bytes consistently with the API's bcrypt input limit, including emoji.
function utf8Bytes(value: string) {
  return Array.from(value).reduce((total, char) => {
    const point = char.codePointAt(0)!;
    return total + (point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4);
  }, 0);
}

export const strongPassword = z
  .string()
  .min(12, 'Use at least 12 characters')
  .max(128)
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[0-9]/, 'Add a number')
  .regex(/[^A-Za-z0-9\s]/u, 'Add a symbol, such as ! or @')
  .refine((value) => utf8Bytes(value) <= 72, 'Use at most 72 UTF-8 bytes')
  .refine(
    (value) => !/^(password|qwerty|letmein|welcome|mittyverse)[\d\W_]*$/i.test(value),
    'Choose a less predictable password',
  );
