import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  json,
  pgEnum,
  pgSequence,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { deliveryZones } from './delivery-zones.js';
import { users } from './users.js';

export const orderStatus = pgEnum('order_status', [
  'pending_payment',
  'paid',
  'processing',
  'completed',
  'cancelled',
]);

export const shippingMethod = pgEnum('shipping_method', ['pickup', 'delivery']);

/**
 * Feeds the numeric part of `INV-202609-0001`. A sequence rather than a count of
 * rows, because two concurrent checkouts must not compute the same number. A
 * rolled back transaction burns a number, which is why gaps are possible and
 * harmless.
 */
export const orderNumberSequence = pgSequence('order_number_seq');

/**
 * The buyer is snapshotted (`buyerEmail`, `buyerName`) and the user reference is
 * `set null`, so closing an account never erases a completed sale. The zone name
 * and fee are snapshotted for the same reason: a later price change must not
 * rewrite what somebody already agreed to pay.
 */
export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderNumber: varchar('order_number', { length: 32 }).notNull().unique(),
    userId: uuid('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    buyerEmail: varchar('buyer_email', { length: 320 }).notNull(),
    buyerName: varchar('buyer_name', { length: 120 }).notNull(),
    status: orderStatus('status').notNull().default('pending_payment'),
    shippingMethod: shippingMethod('shipping_method').notNull(),
    paymentMethod: varchar('payment_method', { length: 32 })
      .notNull()
      .default('manual'),
    /**
     * The provider's reference: invoice id, VA number, QR payload. Null for
     * manual, where the receipt photo is the reference instead. Written once
     * when the payment is initiated; the webhook matches on it, never on the
     * order number, so a provider retry cannot create a second payment.
     */
    paymentReference: varchar('payment_reference', { length: 128 }),
    providerTotal: integer('provider_total'),
    /**
     * The gateway's answer at initiation (QR string, VA number, or payment
     * link, plus expiry), so revisits render it without asking the provider
     * again. Null for manual and once the order leaves pending_payment.
     */
    paymentAction: json('payment_action').$type<Record<
      string,
      string
    > | null>(),
    deliveryZoneId: uuid('delivery_zone_id').references(
      () => deliveryZones.id,
      {
        onDelete: 'set null',
      },
    ),
    deliveryZoneName: varchar('delivery_zone_name', { length: 80 }),
    shippingFee: integer('shipping_fee').notNull().default(0),
    recipientName: varchar('recipient_name', { length: 120 }),
    recipientPhone: varchar('recipient_phone', { length: 32 }),
    address: text('address'),
    note: text('note'),
    subtotal: integer('subtotal').notNull(),
    discountAmount: integer('discount_amount').notNull().default(0),
    voucherCode: varchar('voucher_code', { length: 32 }),
    gatewayFee: integer('gateway_fee').notNull().default(0),
    total: integer('total').notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    paymentConfirmedBy: uuid('payment_confirmed_by').references(
      () => users.id,
      {
        onDelete: 'set null',
      },
    ),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    cancelledReason: text('cancelled_reason'),
    /**
     * Proof of the manual transfer, uploaded by the buyer while unpaid.
     * Columns, not a table: one receipt per order is the whole domain, and a
     * re-upload replaces the previous file rather than versioning it. The URL
     * is what the admin opens; the key is what the storage driver deletes by.
     */
    receiptUrl: text('receipt_url'),
    receiptStorageKey: varchar('receipt_storage_key', { length: 255 }),
    receiptUploadedAt: timestamp('receipt_uploaded_at', { withTimezone: true }),
    /**
     * Short code the buyer shows at the faculty store, for pickup orders.
     * Minted at payment confirmation, not checkout: only paid orders are ever
     * handed over, so an unpaid order has no code worth showing. Unique across
     * every order, so the counter can trust the code on its own; Postgres
     * allows many nulls, which is what delivery orders keep.
     */
    pickupCode: varchar('pickup_code', { length: 12 }).unique(),
    /** Set when the nudge mail goes out, so the sweep never nags twice. */
    nudgeSentAt: timestamp('nudge_sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('orders_user_id_idx').on(table.userId),
    index('orders_status_created_idx').on(table.status, table.createdAt),
    index('orders_status_paid_idx').on(table.status, table.paidAt),
    index('orders_payment_reference_idx').on(table.paymentReference),
    check('orders_subtotal_non_negative', sql`${table.subtotal} >= 0`),
    check('orders_shipping_fee_non_negative', sql`${table.shippingFee} >= 0`),
    check(
      'orders_total_matches',
      sql`${table.total} = ${table.subtotal} - ${table.discountAmount} + ${table.shippingFee} + ${table.gatewayFee}`,
    ),
    check('orders_gateway_fee_non_negative', sql`${table.gatewayFee} >= 0`),
    check(
      'orders_discount_non_negative',
      sql`${table.discountAmount} >= 0 and ${table.discountAmount} <= ${table.subtotal}`,
    ),
  ],
);

export type OrderRow = typeof orders.$inferSelect;
export type NewOrderRow = typeof orders.$inferInsert;
export type OrderStatus = (typeof orderStatus.enumValues)[number];
export type ShippingMethod = (typeof shippingMethod.enumValues)[number];
