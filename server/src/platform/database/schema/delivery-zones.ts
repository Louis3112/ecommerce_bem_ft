import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * Delivery is priced by zone, and pickup is always free. The admin maintains
 * this short list; there is no courier integration by design.
 */
export const deliveryZones = pgTable(
  'delivery_zones',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 80 }).notNull().unique(),
    fee: integer('fee').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check('delivery_zones_fee_non_negative', sql`${table.fee} >= 0`)],
);

export type DeliveryZoneRow = typeof deliveryZones.$inferSelect;
export type NewDeliveryZoneRow = typeof deliveryZones.$inferInsert;
