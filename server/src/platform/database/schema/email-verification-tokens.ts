import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { users } from './users.js';

/**
 * One row per verification mail sent. Same shape as the password reset table
 * on purpose: store only the SHA-256 hash, consume exactly once by marking the
 * row in the same statement that reads it, so a database leak hands out no
 * usable links and two parallel clicks cannot both win.
 */
export const emailVerificationTokens = pgTable('email_verification_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type EmailVerificationTokenRow =
  typeof emailVerificationTokens.$inferSelect;
