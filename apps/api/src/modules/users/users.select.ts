import type { Prisma } from '../../generated/prisma/client.ts';

/** Never expose passwordHash: always select through these. */
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  avatarUrl: true,
  coverUrl: true,
  headline: true,
  bio: true,
  location: true,
  skills: true,
  linkedinUrl: true,
  githubUrl: true,
  websiteUrl: true,
  batch: { select: { id: true, name: true } },
  grade: true,
  school: true,
  interests: true,
  topInterest: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

/** Private onboarding answers: only for the user themself and mentors. */
export const privateUserSelect = {
  dateOfBirth: true,
  learningFormat: true,
  learningNeeds: true,
  availability: true,
} satisfies Prisma.UserSelect;

export const userSummarySelect = {
  id: true,
  name: true,
  avatarUrl: true,
  headline: true,
  role: true,
} satisfies Prisma.UserSelect;
