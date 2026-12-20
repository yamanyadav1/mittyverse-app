import { z } from 'zod';

export const strongPassword = z
  .string()
  .min(12, 'Use at least 12 characters')
  .max(128)
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[0-9]/, 'Add a number')
  .regex(/[^A-Za-z0-9\s]/u, 'Add a symbol, such as ! or @')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Use at most 72 UTF-8 bytes')
  .refine(
    (value) => !/^(password|qwerty|letmein|welcome|mittyverse)[\d\W_]*$/i.test(value),
    'Choose a less predictable password',
  );
