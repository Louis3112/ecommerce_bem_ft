import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgTable,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { carts } from './carts.js';
import { productVariants } from './product-variants.js';

/**
 * A line points at a variant, never at a product, so size and colour are never
 * guessed at checkout. Prices are deliberately not stored here: a cart shows the
 * current price, and the price is snapshotted when the order is created.
 */
export const cartItems = pgTable(
  'cart_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cartId: uuid('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id')
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('cart_items_quantity_positive', sql`${table.quantity} >= 1`),
    unique('cart_items_cart_variant_unique').on(table.cartId, table.variantId),
  ],
);

export type CartItemRow = typeof cartItems.$inferSelect;
