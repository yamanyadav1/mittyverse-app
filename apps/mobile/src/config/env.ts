import { z } from 'zod';

/**
 * Validated runtime config. Expo inlines EXPO_PUBLIC_* variables at build time,
 * so they must be referenced statically (process.env.EXPO_PUBLIC_X), not dynamically.
 */
const envSchema = z.object({
  apiUrl: z.url(),
  appEnv: z.enum(['development', 'staging', 'production']),
});

export const env = envSchema.parse({
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1',
  appEnv: process.env.EXPO_PUBLIC_APP_ENV ?? 'development',
});

export type Env = z.infer<typeof envSchema>;
