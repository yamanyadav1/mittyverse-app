import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { env } from '@/config/env';

const KEY = 'mittyverse.apiUrl';
let cached: string | null | undefined;

async function read(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(KEY) ?? null;
  return SecureStore.getItemAsync(KEY);
}

/**
 * Production always uses the configured live API. Older installations can still
 * have a laptop/server override saved from before server settings were removed.
 * Development and staging retain overrides for testing.
 */
export const serverUrl = {
  async get(): Promise<string> {
    if (env.appEnv !== 'development') {
      if (!env.apiUrl.startsWith('https://'))
        throw new Error('A secure server connection is required.');
      return env.apiUrl;
    }
    if (cached === undefined) cached = await read();
    return cached ?? env.apiUrl;
  },
  async set(url: string): Promise<void> {
    const value = url.trim().replace(/\/+$/, '');
    cached = value;
    if (Platform.OS === 'web') return globalThis.localStorage?.setItem(KEY, value);
    await SecureStore.setItemAsync(KEY, value);
  },
  async reset(): Promise<void> {
    cached = null;
    if (Platform.OS === 'web') return globalThis.localStorage?.removeItem(KEY);
    await SecureStore.deleteItemAsync(KEY);
  },
  /** Calls GET /health and returns true when the API answers. */
  async test(url: string): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(`${url.trim().replace(/\/+$/, '')}/health`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      return res.ok;
    } catch {
      return false;
    }
  },
};
