import { z } from 'zod';

export const roleSchema = z.enum(['STUDENT', 'MENTOR']);
export type LoginRole = z.infer<typeof roleSchema>;

export const loginSchema = z.object({
  email: z.email('Valid email daalo').trim().toLowerCase(),
  password: z.string().min(1, 'Password daalo'),
  role: roleSchema,
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Naam kam se kam 2 characters ka ho'),
    email: z.email('Valid email daalo').trim().toLowerCase(),
    password: z.string().min(8, 'Password kam se kam 8 characters ka ho'),
    role: roleSchema,
    inviteCode: z.string().trim().optional(),
  })
  .refine((v) => v.role !== 'MENTOR' || !!v.inviteCode, {
    message: 'Mentor invite code zaroori hai',
    path: ['inviteCode'],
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
