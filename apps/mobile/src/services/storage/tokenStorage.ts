import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'mittyverse.accessToken';

/**
 * Tokens live in the Keychain (iOS) / Keystore (Android).
 * SecureStore is not available on web, so we fall back to localStorage there.
 */
export const tokenStorage = {
  async getAccessToken(): Promise<string | null> {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(ACCESS_TOKEN_KEY) ?? null;
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  },
  async setAccessToken(token: string): Promise<void> {
    if (Platform.OS === 'web') return globalThis.localStorage?.setItem(ACCESS_TOKEN_KEY, token);
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
  },
  async clear(): Promise<void> {
    if (Platform.OS === 'web') return globalThis.localStorage?.removeItem(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  },
};
