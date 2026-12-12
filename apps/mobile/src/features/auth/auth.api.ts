import { api } from '@/services/api/client';
import type { AuthResponse, User } from '@/types/models';

import type { LoginInput, SignupInput } from './auth.schema';

export const authApi = {
  login: (input: LoginInput) => api.post<AuthResponse>('/auth/login', input, { auth: false }),
  register: (input: SignupInput) =>
    api.post<AuthResponse>('/auth/register', input, { auth: false }),
  me: () => api.get<User>('/users/me'),
};
