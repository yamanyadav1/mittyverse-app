import { create } from 'zustand';

import { useChildStore } from '@/features/parents/childStore';
import { unregisterPushDevice } from '@/features/notifications/pushDevice';
import { tokenStorage } from '@/services/storage/tokenStorage';
import { api } from '@/services/api/client';
import type { AuthResponse, User } from '@/types/models';

import { authApi } from './auth.api';

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  /** Restore session from secure storage on app start. */
  bootstrap: () => Promise<void>;
  setSession: (res: AuthResponse) => Promise<void>;
  setUser: (user: User) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'idle',
  user: null,

  bootstrap: async () => {
    set({ status: 'loading' });
    const token = await tokenStorage.getAccessToken();
    if (!token) return set({ status: 'unauthenticated' });
    try {
      const user = await authApi.me();
      set({ user, status: 'authenticated' });
    } catch {
      await tokenStorage.clear();
      set({ user: null, status: 'unauthenticated' });
    }
  },

  setSession: async ({ user, accessToken }) => {
    await tokenStorage.setAccessToken(accessToken);
    set({ user, status: 'authenticated' });
  },

  setUser: (user) => set({ user }),

  signOut: async () => {
    set({ user: null, status: 'loading' });
    try {
      await unregisterPushDevice().catch(() => undefined);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        await api.post('/auth/logout', {}, { signal: controller.signal });
      } catch {
        /* Local signout still works offline. */
      } finally {
        clearTimeout(timer);
      }
      await tokenStorage.clear();
      useChildStore.getState().setChildId(null);
    } finally {
      set({ status: 'unauthenticated' });
    }
  },
}));

/** Convenience: role of the logged-in user (mentor UI is also used by admins). */
export const useRole = () =>
  useAuthStore((s) => {
    const role = s.user?.role;
    if (!role) return null;
    return role === 'ADMIN' ? 'MENTOR' : role;
  });
