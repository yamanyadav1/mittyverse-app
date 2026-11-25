import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authApi } from './auth.api';
import { useAuthStore } from './auth.store';

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({ mutationFn: authApi.login, onSuccess: setSession });
}

export function useRegister() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({ mutationFn: authApi.register, onSuccess: setSession });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const signOut = useAuthStore((s) => s.signOut);
  return async () => {
    await signOut();
    queryClient.clear(); // never leak one user's cached data to the next
  };
}
