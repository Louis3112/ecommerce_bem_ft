import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';
import {
  DEFAULT_PUBLIC_UPLOAD_URL,
  DEFAULT_UPLOAD_DIR,
  StorageDriver,
} from './storage.config.js';
import { TTL_PATTERN } from './ttl.js';

export enum NodeEnv {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

export const DEFAULT_CORS_ORIGINS = 'http://localhost:5173';
export const DEFAULT_GOOGLE_CALLBACK_URL =
  'http://localhost:3000/auth/google/callback';

class EnvironmentVariables {
  @IsEnum(NodeEnv)
  @IsOptional()
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  PORT: number = 3000;

  @IsString()
  @MinLength(1)
  DATABASE_URL: string;

  @IsString()
  @IsOptional()
  CORS_ORIGINS: string = DEFAULT_CORS_ORIGINS;

  @IsString()
  @MinLength(32, {
    message: 'JWT_ACCESS_SECRET must be at least 32 characters',
  })
  JWT_ACCESS_SECRET: string;

  @IsString()
  @Matches(TTL_PATTERN, {
    message: 'JWT_ACCESS_TTL must look like 15m, 2h or 7d',
  })
  @IsOptional()
  JWT_ACCESS_TTL: string = '15m';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  PASSWORD_RESET_TTL_MINUTES: number = 60;

  /**
   * Tracing switch. Anything but the string 'true' means the OTel SDK never
   * initializes: no spans, no exporter, no patched modules, zero overhead.
   * The dev compose profile sets it; prod never sees it.
   */
  @IsString()
  @IsOptional()
  OTEL_ENABLED?: string;

  @IsString()
  @IsOptional()
  OTEL_EXPORTER_OTLP_ENDPOINT?: string;

  @IsString()
  @MinLength(1)
  @IsOptional()
  FRONTEND_URL?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  UNPAID_ORDER_TTL_HOURS: number = 24;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  JWT_REFRESH_TTL_DAYS: number = 30;

  /**
   * Google login is registered only when both id and secret are present, so a
   * clone without Google credentials still boots and still serves email login.
   */
  @IsString()
  @IsOptional()
  GOOGLE_CLIENT_ID?: string;

  @IsString()
  @IsOptional()
  GOOGLE_CLIENT_SECRET?: string;

  @IsString()
  @IsOptional()
  GOOGLE_CALLBACK_URL: string = DEFAULT_GOOGLE_CALLBACK_URL;

  @IsString()
  @IsOptional()
  PAYMENT_BANK_NAME?: string;

  @IsString()
  @IsOptional()
  PAYMENT_ACCOUNT_NUMBER?: string;

  @IsString()
  @IsOptional()
  PAYMENT_ACCOUNT_NAME?: string;

  @IsString()
  @IsOptional()
  PAYMENT_INSTRUCTIONS?: string;

  @IsString()
  @IsOptional()
  PAKASIR_SLUG?: string;

  @IsString()
  @IsOptional()
  PAKASIR_API_KEY?: string;

  @IsString()
  @IsOptional()
  PAKASIR_WEBHOOK_SECRET?: string;

  @IsEnum(StorageDriver)
  @IsOptional()
  STORAGE_DRIVER: StorageDriver = StorageDriver.Local;

  @IsString()
  @IsOptional()
  STORAGE_LOCAL_DIR: string = DEFAULT_UPLOAD_DIR;

  @IsString()
  @IsOptional()
  STORAGE_PUBLIC_URL: string = DEFAULT_PUBLIC_UPLOAD_URL;

  @IsString()
  @IsOptional()
  SMTP_HOST?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  SMTP_PORT: number = 1025;

  @IsString()
  @IsOptional()
  SMTP_USER?: string;

  @IsString()
  @IsOptional()
  SMTP_PASSWORD?: string;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  @IsOptional()
  SMTP_SECURE: boolean = false;

  @IsString()
  @IsOptional()
  MAIL_FROM: string = 'FT UNESA Store <no-reply@localhost>';

  @IsEmail()
  @IsOptional()
  ADMIN_NOTIFICATION_EMAIL?: string;
}

/**
 * Wired through `ConfigModule.forRoot({ validate })`, so a missing or malformed
 * variable stops the process at boot instead of failing on the first query.
 */
export function validateEnvironment(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const validated = plainToInstance(EnvironmentVariables, config, {
    exposeDefaultValues: true,
  });

  const errors = validateSync(validated);

  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n${errors.toString()}`);
  }

  const hasGoogleId = validated.GOOGLE_CLIENT_ID !== undefined;
  const hasGoogleSecret = validated.GOOGLE_CLIENT_SECRET !== undefined;

  if (hasGoogleId !== hasGoogleSecret) {
    throw new Error(
      'Environment validation failed: GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set together',
    );
  }

  return {
    NODE_ENV: validated.NODE_ENV,
    PORT: validated.PORT,
    DATABASE_URL: validated.DATABASE_URL,
    CORS_ORIGINS: validated.CORS_ORIGINS,
    JWT_ACCESS_SECRET: validated.JWT_ACCESS_SECRET,
    JWT_ACCESS_TTL: validated.JWT_ACCESS_TTL,
    PASSWORD_RESET_TTL_MINUTES: validated.PASSWORD_RESET_TTL_MINUTES,
    FRONTEND_URL: validated.FRONTEND_URL,
    OTEL_ENABLED: validated.OTEL_ENABLED,
    OTEL_EXPORTER_OTLP_ENDPOINT: validated.OTEL_EXPORTER_OTLP_ENDPOINT,
    UNPAID_ORDER_TTL_HOURS: validated.UNPAID_ORDER_TTL_HOURS,
    JWT_REFRESH_TTL_DAYS: validated.JWT_REFRESH_TTL_DAYS,
    GOOGLE_CLIENT_ID: validated.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: validated.GOOGLE_CLIENT_SECRET,
    GOOGLE_CALLBACK_URL: validated.GOOGLE_CALLBACK_URL,
    PAYMENT_BANK_NAME: validated.PAYMENT_BANK_NAME,
    PAYMENT_ACCOUNT_NUMBER: validated.PAYMENT_ACCOUNT_NUMBER,
    PAYMENT_ACCOUNT_NAME: validated.PAYMENT_ACCOUNT_NAME,
    PAYMENT_INSTRUCTIONS: validated.PAYMENT_INSTRUCTIONS,
    PAKASIR_SLUG: validated.PAKASIR_SLUG,
    PAKASIR_API_KEY: validated.PAKASIR_API_KEY,
    PAKASIR_WEBHOOK_SECRET: validated.PAKASIR_WEBHOOK_SECRET,
    STORAGE_DRIVER: validated.STORAGE_DRIVER,
    STORAGE_LOCAL_DIR: validated.STORAGE_LOCAL_DIR,
    STORAGE_PUBLIC_URL: validated.STORAGE_PUBLIC_URL,
    SMTP_HOST: validated.SMTP_HOST,
    SMTP_PORT: validated.SMTP_PORT,
    SMTP_USER: validated.SMTP_USER,
    SMTP_PASSWORD: validated.SMTP_PASSWORD,
    SMTP_SECURE: validated.SMTP_SECURE,
    MAIL_FROM: validated.MAIL_FROM,
    ADMIN_NOTIFICATION_EMAIL: validated.ADMIN_NOTIFICATION_EMAIL,
  };
}
