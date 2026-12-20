import 'dotenv/config';
import { z } from 'zod';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    CORS_ORIGINS: z
      .string()
      .default('')
      .transform((v) =>
        v
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//, 'Set a MongoDB connection string'),
    DATABASE_URL: z.string().optional(),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
    JWT_EXPIRES_IN: z.string().default('7d'),
    MENTOR_INVITE_CODE: z.string().min(6),
    EMAIL_PROVIDER: z.enum(['resend', 'brevo', 'firebase']).default('resend'),
    FIREBASE_WEB_API_KEY: z.string().trim().min(1).optional(),
    // Keep existing deployments on their current flow until the server credential is configured.
    FIREBASE_EMAIL_MODE: z.enum(['signin', 'verification']).default('signin'),
    FIREBASE_PROJECT_ID: z
      .string()
      .regex(/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/)
      .default('mittyverse-lms'),
    FIREBASE_SERVICE_ACCOUNT_FILE: z.string().trim().min(1).optional(),
    BREVO_API_KEY: z.string().trim().min(1).optional(),
    RESEND_API_KEY: z.string().trim().min(1).optional(),
    OTP_FROM_EMAIL: z.email().optional(),
    EXPO_PUSH_ACCESS_TOKEN: z.string().trim().min(1).optional(),
    PUBLIC_BASE_URL: z.url().default('http://localhost:4000'),
    UPLOAD_DIR: z.string().default('uploads'),
    MAX_UPLOAD_MB: z.coerce.number().positive().default(100),
    /** cloudinary://<key>:<secret>@<cloud>. Used only by the legacy media migration script. */
    CLOUDINARY_URL: z.preprocess(
      // Tolerate values pasted straight from the Cloudinary dashboard,
      // e.g. `CLOUDINARY_URL=cloudinary://...` or with quotes/spaces around it.
      (v) =>
        typeof v === 'string'
          ? v
              .trim()
              .replace(/^CLOUDINARY_URL\s*=\s*/i, '')
              .replace(/^["']|["']$/g, '')
              .trim() || undefined
          : v,
      z.string().startsWith('cloudinary://').optional(),
    ),
  })
  .superRefine((value, ctx) => {
    if (value.NODE_ENV !== 'production') return;
    if (!value.PUBLIC_BASE_URL.startsWith('https://'))
      ctx.addIssue({
        code: 'custom',
        path: ['PUBLIC_BASE_URL'],
        message: 'Production requires HTTPS',
      });
    const options = new URLSearchParams(value.MONGODB_URI.split('?')[1] ?? '');
    for (const [key, option] of options) {
      const name = key.toLowerCase();
      const setting = option.toLowerCase();
      if (
        (['tls', 'ssl'].includes(name) && setting === 'false') ||
        (['tlsinsecure', 'tlsallowinvalidcertificates', 'tlsallowinvalidhostnames'].includes(
          name,
        ) &&
          setting === 'true')
      )
        ctx.addIssue({
          code: 'custom',
          path: ['MONGODB_URI'],
          message: 'Production must not disable MongoDB TLS verification',
        });
    }
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment variables:', z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
