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

export const productSaleType = pgEnum('product_sale_type', [
  'ready_stock',
  'preorder',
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
    saleType: productSaleType('sale_type').notNull().default('ready_stock'),
    preorderStartsAt: timestamp('preorder_starts_at', { withTimezone: true }),
    preorderEndsAt: timestamp('preorder_ends_at', { withTimezone: true }),
    preorderNote: varchar('preorder_note', { length: 300 }),
    basePrice: integer('base_price').notNull(),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('products_status_created_idx').on(table.status, table.createdAt),
    index('products_status_position_idx').on(
      table.status,
      table.position,
      table.createdAt,
    ),
    check('products_base_price_non_negative', sql`${table.basePrice} >= 0`),
    check('products_position_non_negative', sql`${table.position} >= 0`),
    check(
      'products_preorder_window_valid',
      sql`${table.preorderStartsAt} is null or ${table.preorderEndsAt} is null or ${table.preorderEndsAt} > ${table.preorderStartsAt}`,
    ),
  ],
);

export type ProductRow = typeof products.$inferSelect;
export type NewProductRow = typeof products.$inferInsert;
export type ProductStatus = (typeof productStatus.enumValues)[number];
export type ProductSaleType = (typeof productSaleType.enumValues)[number];

/** True when `now` falls within the optional inclusive [startsAt, endsAt] window. */
export function isPreorderWindowOpen(
  window: {
    preorderStartsAt: Date | null;
    preorderEndsAt: Date | null;
  },
  now: Date = new Date(),
): boolean {
  if (window.preorderStartsAt !== null && now < window.preorderStartsAt) {
    return false;
  }
  if (window.preorderEndsAt !== null && now > window.preorderEndsAt) {
    return false;
  }
  return true;
}

/**
 * Ready-stock variants require warehouse stock >= quantity.
 * Pre-order variants ignore warehouse stock and remain sellable whenever the PO window is open.
 */
export function isVariantSellable(
  product: {
    saleType: ProductSaleType;
    preorderStartsAt: Date | null;
    preorderEndsAt: Date | null;
  },
  stock: number,
  quantity = 1,
  now: Date = new Date(),
): boolean {
  if (product.saleType === 'preorder') {
    return isPreorderWindowOpen(product, now);
  }
  return stock >= quantity;
}
