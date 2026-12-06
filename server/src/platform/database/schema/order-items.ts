import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { orders } from './orders.js';
import { productVariants } from './product-variants.js';
import { productSaleType } from './products.js';

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id').references(() => productVariants.id, {
      onDelete: 'set null',
    }),
    productName: varchar('product_name', { length: 140 }).notNull(),
    productSlug: varchar('product_slug', { length: 140 }).notNull(),
    variantSku: varchar('variant_sku', { length: 64 }).notNull(),
    size: varchar('size', { length: 16 }),
    color: varchar('color', { length: 32 }),
    model: varchar('model', { length: 32 }),
    saleType: productSaleType('sale_type').notNull().default('ready_stock'),
    unitPrice: integer('unit_price').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotal: integer('line_total').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('order_items_order_id_idx').on(table.orderId),
    check('order_items_quantity_positive', sql`${table.quantity} >= 1`),
    check('order_items_unit_price_non_negative', sql`${table.unitPrice} >= 0`),
  ],
);

export type OrderItemRow = typeof orderItems.$inferSelect;
