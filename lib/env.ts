import { z } from 'zod';

/**
 * Environment Variable Schema
 * All sensitive configuration must be loaded from environment variables
 * This enforces the KERNEL constraint: NO HARDCODED CREDENTIALS
 */
const envSchema = z.object({
    // Database
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

    // Cloudflare R2 Configuration
    R2_ACCOUNT_ID: z.string().min(1, 'R2_ACCOUNT_ID is required'),
    R2_ACCESS_KEY_ID: z.string().min(1, 'R2_ACCESS_KEY_ID is required'),
    R2_SECRET_ACCESS_KEY: z.string().min(1, 'R2_SECRET_ACCESS_KEY is required'),
    R2_BUCKET_NAME: z.string().min(1, 'R2_BUCKET_NAME is required'),
    R2_PUBLIC_URL: z.string().url('R2_PUBLIC_URL must be a valid URL'),

    // OAuth Configuration
    OAUTH_CLIENT_ID: z.string().min(1, 'OAUTH_CLIENT_ID is required'),
    OAUTH_CLIENT_SECRET: z.string().min(1, 'OAUTH_CLIENT_SECRET is required'),
    OAUTH_REDIRECT_URI: z.string().url('OAUTH_REDIRECT_URI must be a valid URL'),
    OAUTH_AUTHORIZE_URL: z.string().url('OAUTH_AUTHORIZE_URL must be a valid URL'),
    OAUTH_TOKEN_URL: z.string().url('OAUTH_TOKEN_URL must be a valid URL'),

    // JWT Session Secret
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),

    // Application Configuration
    NEXT_PUBLIC_APP_URL: z.string().url('NEXT_PUBLIC_APP_URL must be a valid URL'),
    STORAGE_QUOTA_GB: z.string().default('500').transform(Number),

    // Cron Security
    CRON_SECRET: z.string().min(1, 'CRON_SECRET is required'),
});

/**
 * Validated environment variables
 * This will throw an error at startup if any required variables are missing
 */
export const env = envSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    R2_PUBLIC_URL: process.env.R2_PUBLIC_URL,
    OAUTH_CLIENT_ID: process.env.OAUTH_CLIENT_ID,
    OAUTH_CLIENT_SECRET: process.env.OAUTH_CLIENT_SECRET,
    OAUTH_REDIRECT_URI: process.env.OAUTH_REDIRECT_URI,
    OAUTH_AUTHORIZE_URL: process.env.OAUTH_AUTHORIZE_URL,
    OAUTH_TOKEN_URL: process.env.OAUTH_TOKEN_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    STORAGE_QUOTA_GB: process.env.STORAGE_QUOTA_GB,
    CRON_SECRET: process.env.CRON_SECRET,
});

export type Env = z.infer<typeof envSchema>;
