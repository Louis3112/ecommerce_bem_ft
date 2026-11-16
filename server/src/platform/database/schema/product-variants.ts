import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { products } from './products.js';

/**
 * A sellable unit. Every product has at least one variant, so stock and price
 * always live in the same place: a sticker pack simply has one variant with no
 * size, no colour and no model. `price` overrides the product base price when
 * set. Attributes are partial: a workshirt carries a model, a hoodie does not.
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
    model: varchar('model', { length: 32 }),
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
    /**
     * A UNIQUE constraint treats NULLs as distinct, so a nullable model would
     * quietly let two otherwise identical variants through. Coalescing it makes
     * "no model" a value of its own, which is how the pair behaved before the
     * column existed.
     */
    uniqueIndex('product_variants_product_size_color_model_unique').on(
      table.productId,
      table.size,
      table.color,
      sql`coalesce(${table.model}, '')`,
    ),
  ],
);

export type ProductVariantRow = typeof productVariants.$inferSelect;
export type NewProductVariantRow = typeof productVariants.$inferInsert;
