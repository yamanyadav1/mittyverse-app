import { z } from 'zod';
import { strongPassword } from '@/utils/password-policy';

import type { SignupTimeSlots } from '@/features/onboarding/onboarding.data';

export const roleSchema = z.enum(['STUDENT', 'MENTOR', 'PARENT']);
export type LoginRole = z.infer<typeof roleSchema>;

export const loginSchema = z.object({
  email: z.email('Enter a valid email address').trim().toLowerCase(),
  password: z.string().min(1, 'Enter your password'),
  role: roleSchema,
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.email('Enter a valid email address').trim().toLowerCase(),
    password: strongPassword,
    role: roleSchema,
    inviteCode: z.string().trim().optional(),
    /** Parents: optional; children are added after login. */
    childCode: z.string().trim().optional(),
  })
  .refine((v) => v.role !== 'MENTOR' || !!v.inviteCode, {
    message: 'A mentor invite code is required',
    path: ['inviteCode'],
  });

/** Students sign up on their own from this age; younger ones join through a parent. */
export const ADULT_AGE = 18;

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type SignupInput = RegisterInput & {
  onboarding?: OnboardingAnswers;
  emailOtp?: string;
  firebaseEmailToken?: string;
  emailVerificationToken?: string;
};

/** Answers from the student sign-up quiz (all optional). */
export interface OnboardingAnswers {
  dateOfBirth?: string;
  grade?: string;
  school?: string;
  location?: string;
  interests?: string[];
  topInterest?: string;
  learningFormat?: 'IN_PERSON' | 'ONLINE' | 'BOTH' | 'SELF_PACED';
  learningNeeds?: string[];
  availability?: {
    preset: 'ANYTIME' | 'WEEKDAYS' | 'WEEKENDS' | 'CUSTOM';
    days: Partial<Record<string, string[]>>;
    timeSlots?: Partial<SignupTimeSlots>;
  };
}
