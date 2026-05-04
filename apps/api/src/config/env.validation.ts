import { z } from 'zod';

const nodeEnvSchema = z.enum(['development', 'production', 'test']).default('development');

const coreSchema = z.object({
  NODE_ENV: z.string().optional(),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  AUTH_AUTO_ACTIVATE_USERS: z.string().optional(),
});

function isTruthyEnvFlag(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

/**
 * Validates env before Nest boot. Call after `dotenv.config()` so `apps/api/.env` is loaded.
 * Exits the process on failure (production safety).
 */
export function validateEnvOrExit(): void {
  const parsed = coreSchema.safeParse(process.env);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    console.error(`Invalid environment: ${msg}`);
    process.exit(1);
  }

  const nodeEnv = nodeEnvSchema.safeParse(process.env.NODE_ENV);
  const env = nodeEnv.success ? nodeEnv.data : 'development';

  if (env === 'production' && isTruthyEnvFlag(process.env.AUTH_AUTO_ACTIVATE_USERS)) {
    console.error('AUTH_AUTO_ACTIVATE_USERS must not be enabled when NODE_ENV=production');
    process.exit(1);
  }
}
