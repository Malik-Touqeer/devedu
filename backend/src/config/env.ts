import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  BACKEND_URL: z.string().default('http://localhost:3000'),
  APP_URL: z.string().optional(),

  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),
  SUPABASE_STORAGE_BUCKET: z.string().default('devnixedu-private'),

  JWT_ACCESS_SECRET: z.string().optional().default(''),
  JWT_REFRESH_SECRET: z.string().optional().default(''),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().min(1).max(90).default(30),

  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .default('false')
    .transform((v) => v.toLowerCase() === 'true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASSWORD: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('noreply@devnixedu.com'),
  EMAIL_FROM_NAME: z.string().default('DevNixEdu Platform'),
  LOGIN_SECURITY_ALERTS_ENABLED: z
    .string()
    .optional()
    .default('true')
    .transform((v) => v.toLowerCase() !== 'false'),
  OTP_EXPIRES_MINUTES: z.coerce.number().int().min(3).max(30).default(10),

  SUPER_ADMIN_EMAIL: z.string().optional().default(''),
});

const parsed = rawEnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Backend environment validation failed.');
}

// Ephemeral in-memory secrets ONLY when JWT secrets are unset in non-production
const ephemeralAccessSecret = crypto.randomBytes(32).toString('hex');
const ephemeralRefreshSecret = crypto.randomBytes(32).toString('hex');

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  const missingProd: string[] = [];
  if (!data.SUPABASE_URL) missingProd.push('SUPABASE_URL');
  if (!data.SUPABASE_SERVICE_ROLE_KEY) missingProd.push('SUPABASE_SERVICE_ROLE_KEY');
  if (!data.JWT_ACCESS_SECRET || data.JWT_ACCESS_SECRET.length < 32) {
    missingProd.push('JWT_ACCESS_SECRET (min 32 chars)');
  }
  if (!data.JWT_REFRESH_SECRET || data.JWT_REFRESH_SECRET.length < 32) {
    missingProd.push('JWT_REFRESH_SECRET (min 32 chars)');
  }
  if (missingProd.length > 0) {
    console.warn(
      `[DevNixEdu Backend] Production configuration notice — set these environment variables before serving live traffic: ${missingProd.join(', ')}`
    );
  }
}

export const env = {
  ...data,
  FRONTEND_URL: data.APP_URL || data.FRONTEND_URL,
  BACKEND_URL: data.APP_URL || data.BACKEND_URL,
  JWT_ACCESS_SECRET: data.JWT_ACCESS_SECRET || ephemeralAccessSecret,
  JWT_REFRESH_SECRET: data.JWT_REFRESH_SECRET || ephemeralRefreshSecret,
  USING_EPHEMERAL_JWT_SECRETS: !data.JWT_ACCESS_SECRET || !data.JWT_REFRESH_SECRET,
};

export function isSupabaseConfigured(): boolean {
  const url = env.SUPABASE_URL.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY.trim();
  return Boolean(url && key && (url.startsWith('https://') || url.startsWith('http://')));
}

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST.trim() && env.SMTP_USER.trim() && env.SMTP_PASSWORD.trim());
}

export function getSetupStatus() {
  const missingEnv: string[] = [];
  if (!env.SUPABASE_URL.trim()) missingEnv.push('SUPABASE_URL');
  if (!env.SUPABASE_SERVICE_ROLE_KEY.trim()) missingEnv.push('SUPABASE_SERVICE_ROLE_KEY');

  const optionalMissing: string[] = [];
  if (!env.SMTP_HOST.trim()) optionalMissing.push('SMTP_HOST');
  if (!env.SMTP_USER.trim()) optionalMissing.push('SMTP_USER');
  if (!env.SMTP_PASSWORD.trim()) optionalMissing.push('SMTP_PASSWORD');
  if (env.USING_EPHEMERAL_JWT_SECRETS) {
    optionalMissing.push('JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET');
  }

  return {
    supabaseConfigured: isSupabaseConfigured(),
    smtpConfigured: isSmtpConfigured(),
    jwtSecretsConfigured: !env.USING_EPHEMERAL_JWT_SECRETS,
    storageBucket: env.SUPABASE_STORAGE_BUCKET,
    missingRequiredEnv: missingEnv,
    missingOptionalEnv: optionalMissing,
  };
}
