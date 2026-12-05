import { sql } from 'drizzle-orm';
import { check, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

export const settings = pgTable(
  'store_settings',
  {
    key: varchar('key', { length: 80 }).primaryKey(),
    value: varchar('value', { length: 500 }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'store_settings_unpaid_ttl_bounds',
      sql`(${table.key} <> 'unpaid_order_ttl_hours' or (${table.value} ~ '^[0-9]+$' and ${table.value}::int between 1 and 720))`,
    ),
    check(
      'store_settings_reset_ttl_bounds',
      sql`(${table.key} <> 'password_reset_ttl_minutes' or (${table.value} ~ '^[0-9]+$' and ${table.value}::int between 5 and 1440))`,
    ),
  ],
);

export type SettingRow = typeof settings.$inferSelect;

export const SETTING_DEFS = {
  unpaid_order_ttl_hours: {
    env: 'UNPAID_ORDER_TTL_HOURS',
    min: 1,
    max: 720,
  },
  password_reset_ttl_minutes: {
    env: 'PASSWORD_RESET_TTL_MINUTES',
    min: 5,
    max: 1440,
  },
} as const;

export type SettingKey = keyof typeof SETTING_DEFS;

export function parseSettingValue(key: SettingKey, value: string): number {
  return Number.parseInt(value, 10);
}

export function isSettingKey(value: string): value is SettingKey {
  return value in SETTING_DEFS;
}

export const CHECKOUT_ENABLED_KEY = 'checkout_enabled';
export const DELIVERY_ENABLED_KEY = 'delivery_enabled';
export const REQUIRE_EMAIL_VERIFICATION_KEY = 'require_email_verification';
export const MANUAL_ENABLED_KEY = 'manual_enabled';
export const MANUAL_BANK_NAME_KEY = 'manual_bank_name';
export const MANUAL_ACCOUNT_NUMBER_KEY = 'manual_account_number';
export const MANUAL_ACCOUNT_NAME_KEY = 'manual_account_name';
export const MANUAL_QRIS_URL_KEY = 'manual_qris_url';
export const MANUAL_QRIS_STORAGE_KEY = 'manual_qris_storage_key';
export const PICKUP_LOCATION_KEY = 'pickup_location';
export const PICKUP_HOURS_KEY = 'pickup_hours';

export function parseCheckoutEnabled(value: string | undefined): boolean {
  return value === undefined || value !== 'false';
}
