import { z } from 'zod';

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
    password: z.string().min(8, 'Password must be at least 8 characters'),
    role: roleSchema,
    inviteCode: z.string().trim().optional(),
    /** Parents: the code from their child's app (required; more children can be added later). */
    childCode: z.string().trim().optional(),
  })
  .refine((v) => v.role !== 'MENTOR' || !!v.inviteCode, {
    message: 'A mentor invite code is required',
    path: ['inviteCode'],
  })
  .refine((v) => v.role !== 'PARENT' || !!v.childCode, {
    message: "Enter your child's code to continue",
    path: ['childCode'],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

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
  };
}
