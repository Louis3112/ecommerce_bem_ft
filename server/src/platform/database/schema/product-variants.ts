import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgTable,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { products } from './products.js';

/**
 * A sellable unit. Every product has at least one variant, so stock and price
 * always live in the same place: a sticker pack simply has one variant with no
 * size and no colour. `price` overrides the product base price when set.
 */
export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sku: varchar('sku', { length: 64 }).notNull().unique(),
    size: varchar('size', { length: 16 }),
    color: varchar('color', { length: 32 }),
    price: integer('price'),
    stock: integer('stock').notNull().default(0),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('product_variants_stock_non_negative', sql`${table.stock} >= 0`),
    check('product_variants_price_non_negative', sql`${table.price} >= 0`),
    unique('product_variants_product_size_color_unique').on(
      table.productId,
      table.size,
      table.color,
    ),
  ],
);

export type ProductVariantRow = typeof productVariants.$inferSelect;
export type NewProductVariantRow = typeof productVariants.$inferInsert;
