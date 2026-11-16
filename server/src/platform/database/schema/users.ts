import {
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const userRole = pgEnum('user_role', [
  'customer',
  'admin',
  'super_admin',
]);

/**
 * Email is stored lowercased and trimmed by the service, so the unique index
 * here is the one that decides whether an account already exists.
 */
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 320 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  passwordHash: text('password_hash'),
  googleId: varchar('google_id', { length: 64 }).unique(),
  role: userRole('role').notNull().default('customer'),
  /**
   * A disabled account can neither log in nor refresh, and its access tokens
   * stop being accepted at once because the strategy checks this flag on every
   * request. Disabling is reversible; deleting is not.
   */
  disabledAt: timestamp('disabled_at', { withTimezone: true }),
  /**
   * Null until the owner clicks the link in the verification mail. Password
   * accounts start unverified; Google accounts are verified by the provider
   * at creation, since Google already proved the address.
   */
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type UserRole = (typeof userRole.enumValues)[number];
