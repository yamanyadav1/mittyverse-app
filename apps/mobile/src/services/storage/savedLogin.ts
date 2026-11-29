import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { LoginInput } from '@/features/auth/auth.schema';

const KEY = 'mittyverse.savedLogin';

export interface SavedLogin {
  email: string;
  /** Empty on web: the browser's own password manager handles passwords there. */
  password: string;
  role: LoginInput['role'];
}

/**
 * "Remember me" on the login screen. On phones it lives in the encrypted
 * Keystore / Keychain; on web only the email and tab are kept (never the password).
 */
export const savedLogin = {
  async get(): Promise<SavedLogin | null> {
    try {
      const raw =
        Platform.OS === 'web'
          ? globalThis.localStorage?.getItem(KEY)
          : await SecureStore.getItemAsync(KEY);
      return raw ? (JSON.parse(raw) as SavedLogin) : null;
    } catch {
      return null;
    }
  },
  async set(login: SavedLogin): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(KEY, JSON.stringify({ ...login, password: '' }));
      return;
    }
    await SecureStore.setItemAsync(KEY, JSON.stringify(login));
  },
  async clear(): Promise<void> {
    if (Platform.OS === 'web') return globalThis.localStorage?.removeItem(KEY);
    await SecureStore.deleteItemAsync(KEY);
  },
};
