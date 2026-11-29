import type { Role } from '../generated/prisma/client.ts';
import { ApiError } from '../utils/ApiError.ts';
import { prisma } from './prisma.ts';

/** Roles that may share one email: a parent and the child whose profile they made. */
const SHAREABLE: Role[] = ['PARENT', 'STUDENT'];

/**
 * Throws unless a new `role` account may use this email. An email can be on at most
 * one parent and one student account; mentors and the admin always need their own.
 */
export async function assertEmailFree(email: string, role: Role) {
  const taken = await prisma.user.findMany({ where: { email }, select: { role: true } });
  if (!taken.length) return;
  const clash =
    taken.some((u) => u.role === role) ||
    !SHAREABLE.includes(role) ||
    taken.some((u) => !SHAREABLE.includes(u.role));
  if (clash) {
    throw ApiError.conflict(
      role === 'STUDENT' && taken.some((u) => u.role === 'STUDENT')
        ? 'This email is already used by another student. Use a different email for this child.'
        : 'An account with this email already exists',
    );
  }
}
