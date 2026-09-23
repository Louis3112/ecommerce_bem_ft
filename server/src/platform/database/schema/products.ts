import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { categories } from './categories.js';

export const productStatus = pgEnum('product_status', [
  'draft',
  'published',
  'archived',
]);

/**
 * Prices are integer rupiah, never a decimal: IDR has no minor unit in practice,
 * and integers avoid the rounding questions that come with floats.
 */
export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    categoryId: uuid('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    slug: varchar('slug', { length: 140 }).notNull().unique(),
    name: varchar('name', { length: 140 }).notNull(),
    description: text('description'),
    status: productStatus('status').notNull().default('draft'),
    basePrice: integer('base_price').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('products_status_created_idx').on(table.status, table.createdAt),
    check('products_base_price_non_negative', sql`${table.basePrice} >= 0`),
  ],
);

export type ProductRow = typeof products.$inferSelect;
export type NewProductRow = typeof products.$inferInsert;
export type ProductStatus = (typeof productStatus.enumValues)[number];
