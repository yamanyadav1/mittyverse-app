import { api } from '@/services/api/client';
import type { AuthResponse, User } from '@/types/models';

import type { LoginInput, OnboardingAnswers, RegisterInput } from './auth.schema';

export const authApi = {
  login: (input: LoginInput) => api.post<AuthResponse>('/auth/login', input, { auth: false }),
  register: (input: RegisterInput & { onboarding?: OnboardingAnswers }) =>
    api.post<AuthResponse>('/auth/register', input, { auth: false }),
  me: () => api.get<User>('/users/me'),
};
