import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_URL: z.url(),

  DB_TYPE: z.enum(['mariadb', 'better-sqlite3']).default('mariadb'),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().default('mentor'),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().default('mentor'),
  DB_SYNCHRONIZE: z.stringbool().default(false),

  JWT_SECRET: z.string().min(32),

  STRIPE_SECRET_KEY: z.string().startsWith('sk_'),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_'),

  MAIL_DRIVER: z.enum(['sendgrid', 'fake']).default('sendgrid'),
  SENDGRID_API_KEY: z.string().optional(),
  MAIL_FROM: z.email(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const resultat = envSchema.safeParse(config);
  if (!resultat.success) {
    throw new Error(`Configuration invalide :\n${z.prettifyError(resultat.error)}`);
  }
  return resultat.data;
}
