import {
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { products } from './products.js';

/**
 * A URL rather than a blob. Bytes live in the storage driver and the row keeps the
 * public URL, so the database never holds binary data. `storageKey` is what lets a
 * delete remove the object as well; it is null for an image attached by pasting a
 * URL, which the API does not own.
 */
export const productImages = pgTable('product_images', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  storageKey: varchar('storage_key', { length: 512 }),
  alt: varchar('alt', { length: 160 }),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ProductImageRow = typeof productImages.$inferSelect;
export type NewProductImageRow = typeof productImages.$inferInsert;
