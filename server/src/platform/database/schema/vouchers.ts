import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * Discount codes the admin hands out. Percent or fixed rupiah off the
 * subtotal, optional minimum spend, usage cap and window. A voucher is
 * validated at checkout and frozen onto the order (code + amount), so later
 * edits never rewrite what somebody already paid.
 */
export const vouchers = pgTable(
  'vouchers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: varchar('code', { length: 32 }).notNull().unique(),
    percentOff: integer('percent_off'),
    amountOff: integer('amount_off'),
    minSubtotal: integer('min_subtotal').notNull().default(0),
    maxUses: integer('max_uses'),
    usedCount: integer('used_count').notNull().default(0),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'vouchers_exactly_one_kind',
      sql`num_nonnulls(${table.percentOff}, ${table.amountOff}) = 1`,
    ),
    check(
      'vouchers_percent_range',
      sql`${table.percentOff} is null or (${table.percentOff} between 1 and 100)`,
    ),
    check(
      'vouchers_amount_positive',
      sql`${table.amountOff} is null or ${table.amountOff} > 0`,
    ),
    check('vouchers_min_non_negative', sql`${table.minSubtotal} >= 0`),
    check(
      'vouchers_uses_non_negative',
      sql`${table.usedCount} >= 0 and (${table.maxUses} is null or ${table.maxUses} > 0)`,
    ),
  ],
);

export type VoucherRow = typeof vouchers.$inferSelect;
