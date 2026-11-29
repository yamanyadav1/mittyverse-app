import { env } from '../../config/env.ts';
import { signAccessToken } from '../../lib/jwt.ts';
import { ADULT_AGE, ageOn } from '../../lib/age.ts';
import { hashPassword, verifyPassword } from '../../lib/password.ts';
import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { parentsService } from '../parents/parents.service.ts';
import { publicUserSelect } from '../users/users.select.ts';
import type { LoginInput, RegisterInput } from './auth.schema.ts';

export const UNDER_18_MESSAGE =
  'Students under 18 join through a parent. Ask your parent to sign up as a Parent and create your profile.';

export const authService = {
  async register({ inviteCode, password, onboarding, childCode, ...input }: RegisterInput) {
    if (input.role === 'MENTOR' && inviteCode !== env.MENTOR_INVITE_CODE) {
      throw ApiError.forbidden('Invalid mentor invite code');
    }
    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) throw ApiError.conflict('An account with this email already exists');
    // Students under 18 don't sign up themselves: a parent creates their profile.
    if (input.role === 'STUDENT') {
      const dob = onboarding?.dateOfBirth;
      if (!dob) throw ApiError.badRequest('Please enter your date of birth');
      if (ageOn(dob) < ADULT_AGE) throw ApiError.badRequest(UNDER_18_MESSAGE);
    }
    // Check a child's code first, so a typo doesn't leave a half-finished sign-up.
    const child =
      input.role === 'PARENT' && childCode ? await parentsService.childForCode(childCode) : null;

    // New students join the most recent batch until a mentor moves them.
    const batchId =
      input.batchId ??
      (input.role === 'STUDENT'
        ? (await prisma.batch.findFirst({ orderBy: { createdAt: 'desc' } }))?.id
        : undefined);

    const user = await prisma.user.create({
      data: {
        ...input,
        batchId,
        ...(onboarding && input.role === 'STUDENT'
          ? {
              ...onboarding,
              dateOfBirth: onboarding.dateOfBirth
                ? new Date(`${onboarding.dateOfBirth}T00:00:00.000Z`)
                : undefined,
            }
          : {}),
        passwordHash: await hashPassword(password),
      },
      select: publicUserSelect,
    });
    if (child) await prisma.parentLink.create({ data: { parentId: user.id, childId: child.id } });
    return { user, accessToken: signAccessToken({ sub: user.id, role: user.role }) };
  },

  async login({ email, password, role }: LoginInput) {
    const record = await prisma.user.findUnique({ where: { email } });
    if (!record || !(await verifyPassword(password, record.passwordHash))) {
      throw ApiError.unauthorized('Invalid email or password');
    }
    // Admins may log in from either tab.
    if (record.role !== role && record.role !== 'ADMIN') {
      throw ApiError.forbidden(`This account is not a ${role.toLowerCase()} account`);
    }
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: record.id },
      select: publicUserSelect,
    });
    return { user, accessToken: signAccessToken({ sub: user.id, role: user.role }) };
  },
};
