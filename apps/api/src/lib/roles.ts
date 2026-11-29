import type { Role } from '../generated/prisma/enums.ts';

/** Mentors and admins run the makerspace; students and parents only see their own things. */
export const isStaff = (role: Role) => role === 'MENTOR' || role === 'ADMIN';
