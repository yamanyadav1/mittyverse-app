import { z } from 'zod';
import { strongPassword } from '../../lib/password-policy.ts';

import { ADULT_AGE, MAX_STUDENT_AGE, ageOn } from '../../lib/age.ts';
import { slotCode, timeRange } from '../signup-time-slots/signup-time-slots.schema.ts';

const email = z.email().trim().toLowerCase();
const password = strongPassword;
const emailOtp = z
  .string()
  .regex(/^\d{6}$/, 'Enter the 6-digit email code')
  .optional();
export const sendSignupCodeSchema = z.object({ email });
export const verifySignupCodeSchema = z.object({
  email,
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});
const emailVerificationToken = z.uuid().optional();
const firebaseEmailToken = z.uuid().optional();
export const firebaseLinkQuerySchema = z.object({
  mode: z.enum(['signIn', 'verifyEmail', 'resetPassword', 'recoverEmail']).optional(),
  oobCode: z.string().min(1).max(4096).optional(),
  challenge: z.uuid().optional(),
  continueUrl: z.url().max(4096).optional(),
});
export const firebaseLinkCompleteSchema = z.object({
  mode: z.enum(['signIn', 'verifyEmail']).default('signIn'),
  email,
  challenge: z.uuid(),
  oobCode: z.string().min(1).max(4096).optional(),
});

const day = z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']);
const tags = z.array(z.string().trim().min(1).max(60)).max(20);
const validDob = z.iso.date('Enter a valid date of birth').refine((dob) => {
  const age = ageOn(dob);
  return age >= 0 && age <= MAX_STUDENT_AGE;
}, 'Enter a valid date of birth');
const adultDob = validDob.refine(
  (dob) => ageOn(dob) >= ADULT_AGE,
  `Students must be at least ${ADULT_AGE} to sign up on their own. Younger students join through a parent.`,
);

/** Answers from the student sign-up quiz. Everything is optional. */
export const onboardingSchema = z.object({
  dateOfBirth: adultDob.optional(),
  grade: z.string().trim().max(20).optional(),
  school: z.string().trim().max(120).optional(),
  location: z.string().trim().max(80).optional(),
  interests: tags.optional(),
  topInterest: z.string().trim().max(60).optional(),
  learningFormat: z.enum(['IN_PERSON', 'ONLINE', 'BOTH', 'SELF_PACED']).optional(),
  learningNeeds: tags.optional(),
  availability: z
    .object({
      preset: z.enum(['ANYTIME', 'WEEKDAYS', 'WEEKENDS', 'CUSTOM']),
      days: z.partialRecord(day, z.array(slotCode).max(4)).default({}),
      timeSlots: z.partialRecord(slotCode, timeRange).optional(),
    })
    .optional(),
});

/** A parent creates the account for a child under 18. */
export const createChildSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  emailOtp,
  firebaseEmailToken,
  emailVerificationToken,
  password,
  dateOfBirth: validDob.refine(
    (dob) => ageOn(dob) < ADULT_AGE,
    `Students ${ADULT_AGE} or older sign up themselves and can share their parent code.`,
  ),
  grade: z.string().trim().max(20).optional(),
  school: z.string().trim().max(120).optional(),
  /** Same answers a student gives when signing up (interests, format, notes, time slots). */
  onboarding: onboardingSchema.omit({ dateOfBirth: true }).optional(),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email,
    emailOtp,
    firebaseEmailToken,
    emailVerificationToken,
    password,
    role: z.enum(['STUDENT', 'MENTOR', 'PARENT']).default('STUDENT'),
    /** Parents: optional, links a child straight away (children can be added after login). */
    childCode: z.string().trim().min(4).max(12).optional(),
    inviteCode: z.string().optional(),
    onboarding: onboardingSchema.optional(),
  })
  .refine((v) => v.role !== 'MENTOR' || !!v.inviteCode, {
    message: 'Mentor invite code is required',
    path: ['inviteCode'],
  })
  .refine((v) => v.role !== 'STUDENT' || !!v.onboarding?.dateOfBirth, {
    message: 'Enter your date of birth',
    path: ['onboarding', 'dateOfBirth'],
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
  /** The role tab the user picked on the login screen. */
  role: z.enum(['STUDENT', 'MENTOR', 'PARENT']),
});

export type CreateChildInput = z.infer<typeof createChildSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
