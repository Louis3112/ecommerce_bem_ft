import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { isUniqueViolation } from '@/platform/database/postgres.errors.js';
import { orderItems } from '@/platform/database/schema/order-items.js';
import type { OrderStatus } from '@/platform/database/schema/orders.js';
import { orders } from '@/platform/database/schema/orders.js';
import { productVariants } from '@/platform/database/schema/product-variants.js';
import { ApiException } from '@/shared/http/exception.js';
import type { ApiErrorDetailDto } from '@/shared/http/response.dto.js';
import { escapeLikePattern } from '@/shared/text/like.js';
import type { PaginatedData } from '@/shared/pagination/pagination.dto.js';
import { paginate } from '@/shared/pagination/pagination.dto.js';
import { randomBytes } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { toOrderId } from '@/shared/auth/entity-id.js';
import { notifySafely } from '@/platform/notifications/notify-safely.js';
import {
  and,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  lt,
  or,
  sql,
} from 'drizzle-orm';
import { parseReportWindow } from './order-report.service.js';
import type {
  AdminOrderQueryDto,
  BulkProcessOrdersResultDto,
  OrderDto,
  OrderExportQueryDto,
  OrderSummaryDto,
  UpdateOrderStatusDto,
} from '../dto/order.dto.js';
import { OrderNotificationsService } from '../order-notifications.service.js';
import { OrdersService } from '../orders.service.js';

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

/**
 * Six unambiguous characters, no vowels, so the code reads cleanly over a
 * counter and can never spell anything. The alphabet does not make the code
 * unique; `orders_pickup_code_unique` and the retry below do.
 */
const PICKUP_ALPHABET = 'BCDFGHJKMPQRSTVWXYZ23456789';

/** Codes to burn before giving up on landing a free one. */
const PICKUP_CODE_ATTEMPTS = 5;

export function generatePickupCode(): string {
  const bytes = randomBytes(6);
  let code = '';

  for (const byte of bytes) {
    code += PICKUP_ALPHABET[byte % PICKUP_ALPHABET.length];
  }

  return code;
}

/**
 * Runs `attempt` with a fresh code, minting another when the write comes back
 * as a duplicate. A random six-character code can land on one already handed
 * out, and the counter has to trust the code on its own, so the second
 * confirmation mints again instead of failing.
 *
 * Each attempt has to be its own savepoint: Postgres aborts the whole
 * transaction on a unique violation, and only a rollback to the savepoint
 * makes the retry possible.
 */
export async function withUniquePickupCode<T>(
  attempt: (code: string) => Promise<T>,
  mint: () => string = generatePickupCode,
): Promise<T> {
  for (let tries = 1; ; tries += 1) {
    try {
      return await attempt(mint());
    } catch (error) {
      if (!isUniqueViolation(error) || tries >= PICKUP_CODE_ATTEMPTS) {
        throw error;
      }
    }
  }
}

@Injectable()
export class OrdersAdminService {
  private readonly logger = new Logger(OrdersAdminService.name);

  constructor(
    @Inject(DATABASE) readonly db: Database,
    private readonly ordersService: OrdersService,
    private readonly notifications: OrderNotificationsService,
  ) {}

  async list(
    query: AdminOrderQueryDto,
  ): Promise<PaginatedData<OrderSummaryDto>> {
    const conditions = [];

    if (query.status !== undefined) {
      conditions.push(eq(orders.status, query.status));
    }

    if (query.search !== undefined && query.search !== '') {
      const pattern = `%${escapeLikePattern(query.search)}%`;
      conditions.push(
        or(
          ilike(orders.orderNumber, pattern),
          ilike(orders.buyerEmail, pattern),
          ilike(orders.buyerName, pattern),
        ),
      );
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await this.db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        total: orders.total,
        paidAt: orders.paidAt,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt))
      .limit(query.perPage)
      .offset(query.offset);

    const [counted] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(orders)
      .where(where);

    const itemCounts = await this.ordersService.itemCountsFor(
      rows.map((row) => toOrderId(row.id)),
    );

    return paginate(
      rows.map((row) => ({
        ...row,
        itemCount: itemCounts.get(row.id) ?? 0,
        paidAt: row.paidAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
      })),
      counted?.total ?? 0,
      query,
    );
  }

  async exportCsv(query: OrderExportQueryDto): Promise<string> {
    const conditions = [];
    const usePaidTimestamp =
      query.scope === 'paid_all' || query.scope === 'completed';

    if (query.scope !== undefined) {
      if (query.scope === 'paid_all') {
        conditions.push(
          inArray(orders.status, ['paid', 'processing', 'completed']),
        );
      } else if (query.scope === 'completed') {
        conditions.push(eq(orders.status, 'completed'));
      } else if (query.scope === 'pending_payment') {
        conditions.push(eq(orders.status, 'pending_payment'));
      }
    } else if (query.status !== undefined) {
      conditions.push(eq(orders.status, query.status));
    }

    if (query.startDate !== undefined || query.endDate !== undefined) {
      if (!query.startDate || !query.endDate) {
        throw ApiException.badRequest(
          'Both startDate and endDate must be provided together',
        );
      }
      const window = parseReportWindow(query.startDate, query.endDate);
      const col = usePaidTimestamp ? orders.paidAt : orders.createdAt;
      conditions.push(gte(col, window.startAt));
      conditions.push(lt(col, window.endExclusive));
    } else if (query.month !== undefined) {
      conditions.push(
        sql`to_char(${orders.createdAt} at time zone 'Asia/Jakarta', 'YYYY-MM') = ${query.month}`,
      );
    }

    if (query.saleType !== undefined) {
      conditions.push(
        exists(
          this.db
            .select({ present: sql`1` })
            .from(orderItems)
            .where(
              and(
                eq(orderItems.orderId, orders.id),
                eq(orderItems.saleType, query.saleType),
              ),
            ),
        ),
      );
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await this.db
      .select({
        orderNumber: orders.orderNumber,
        status: orders.status,
        buyerEmail: orders.buyerEmail,
        buyerName: orders.buyerName,
        paymentMethod: orders.paymentMethod,
        subtotal: orders.subtotal,
        discountAmount: orders.discountAmount,
        shippingFee: orders.shippingFee,
        total: orders.total,
        paidAt: orders.paidAt,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt))
      .limit(5000);

    const cell = (value: string | number): string =>
      /[",\n]/.test(String(value))
        ? `"${String(value).replace(/"/g, '""')}"`
        : String(value);

    const lines = [
      'order_number,status,buyer_email,buyer_name,payment_method,subtotal,shipping_fee,total,created_at,discount_amount,paid_at',
      ...rows.map((row) =>
        [
          row.orderNumber,
          row.status,
          row.buyerEmail,
          row.buyerName,
          row.paymentMethod,
          row.subtotal,
          row.shippingFee,
          row.total,
          row.createdAt.toISOString(),
          row.discountAmount,
          row.paidAt ? row.paidAt.toISOString() : '',
        ]
          .map(cell)
          .join(','),
      ),
    ];

    return lines.join('\n') + '\n';
  }

  async get(orderId: string): Promise<OrderDto> {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      throw ApiException.notFound(`No order with the id ${orderId}`);
    }

    return this.ordersService.toOrderDto(order);
  }

  /**
   * The moment stock actually moves. Every line is decremented with a
   * `stock >= quantity` guard, so a sold out line fails the whole transaction
   * instead of going negative, and the admin gets told which one.
   */
  async confirmPayment(orderId: string, adminId: string): Promise<OrderDto> {
    await this.confirmPaymentIn(this.db, orderId, adminId);

    const confirmed = await this.get(orderId);
    await notifySafely(
      this.logger,
      () => this.notifications.paymentConfirmed(confirmed),
      `Confirmation mail for ${orderId}`,
    );

    this.logger.log(
      `Confirmed ${confirmed.orderNumber} via ${confirmed.paymentMethod}`,
    );

    return confirmed;
  }

  async confirmPaymentIn(
    db: Database,
    orderId: string,
    adminId: string | null,
  ): Promise<boolean> {
    let paid = false;

    await db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout = '8s'`);

      const [order] = await tx
        .execute<{ id: string; status: string }>(
          sql`
        select id, status from orders where id = ${orderId}
        limit 1 for update
      `,
        )
        .then((result) => result.rows);

      if (!order) {
        throw ApiException.notFound(`No order with the id ${orderId}`);
      }

      if (order.status !== 'pending_payment') {
        throw ApiException.conflict(
          `An order that is ${order.status} cannot be paid again`,
        );
      }

      const lines = await tx
        .select({
          variantId: orderItems.variantId,
          variantSku: orderItems.variantSku,
          quantity: orderItems.quantity,
          saleType: orderItems.saleType,
        })
        .from(orderItems)
        .where(eq(orderItems.orderId, orderId));

      const shortages: ApiErrorDetailDto[] = [];

      for (const line of lines) {
        // Pre-order items are produced on demand and never consume warehouse stock.
        if (line.saleType === 'preorder') {
          continue;
        }

        if (line.variantId === null) {
          shortages.push({
            field: line.variantSku,
            message: 'This variant no longer exists, cancel the order',
          });
          continue;
        }

        const decremented = await tx
          .update(productVariants)
          .set({
            stock: sql`${productVariants.stock} - ${line.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(productVariants.id, line.variantId),
              gte(productVariants.stock, line.quantity),
            ),
          )
          .returning({ id: productVariants.id });

        if (decremented.length === 0) {
          shortages.push({
            field: line.variantSku,
            message: `Only the stock left at confirmation matters, and it is short of ${line.quantity}`,
          });
        }
      }

      if (shortages.length > 0) {
        throw ApiException.conflict(
          'Stock ran out before payment was confirmed, cancel the order or restock',
          shortages,
        );
      }

      const [confirmed] = await tx
        .select({
          id: orders.id,
          shippingMethod: orders.shippingMethod,
        })
        .from(orders)
        .where(eq(orders.id, orderId))
        .limit(1);

      if (!confirmed) {
        throw ApiException.notFound(`No order with the id ${orderId}`);
      }

      const paidAt = new Date();
      const flip = (pickupCode?: string) =>
        tx
          .update(orders)
          .set({
            status: 'paid',
            paidAt,
            paymentConfirmedBy: adminId,
            ...(pickupCode === undefined ? {} : { pickupCode }),
            updatedAt: new Date(),
          })
          .where(
            and(eq(orders.id, orderId), eq(orders.status, 'pending_payment')),
          )
          .returning({ id: orders.id });

      const flipped =
        confirmed.shippingMethod === 'pickup'
          ? await withUniquePickupCode((pickupCode) =>
              tx.transaction(() => flip(pickupCode)),
            )
          : await flip();

      if (flipped.length === 0) {
        throw ApiException.conflict(
          'This order stopped waiting for payment, nothing was taken',
        );
      }

      paid = true;
    });

    return paid;
  }

  async advanceStatus(
    orderId: string,
    input: UpdateOrderStatusDto,
  ): Promise<OrderDto> {
    const [order] = await this.db
      .select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      throw ApiException.notFound(`No order with the id ${orderId}`);
    }

    if (!ALLOWED_TRANSITIONS[order.status].includes(input.status)) {
      throw ApiException.conflict(
        `An order that is ${order.status} cannot become ${input.status}`,
      );
    }

    const flipped = await this.db
      .update(orders)
      .set({ status: input.status, updatedAt: new Date() })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.status, order.status as OrderStatus),
        ),
      )
      .returning({ id: orders.id });

    if (flipped.length === 0) {
      throw ApiException.conflict(
        'This order changed while advancing, nothing was done',
      );
    }

    const advanced = await this.get(orderId);
    await notifySafely(
      this.logger,
      () => this.notifications.statusChanged(advanced),
      `Status mail for ${orderId}`,
    );

    this.logger.log(`Advanced ${advanced.orderNumber} to ${advanced.status}`);

    return advanced;
  }

  /**
   * Moves every currently `paid` order to `processing` in a single atomic SQL
   * statement. Pending, already-processing, completed, and cancelled orders are
   * untouched. Notifications run without N+1 order reloads.
   */
  async processAllPaid(): Promise<BulkProcessOrdersResultDto> {
    const updated = await this.db
      .update(orders)
      .set({ status: 'processing', updatedAt: new Date() })
      .where(eq(orders.status, 'paid'))
      .returning({
        id: orders.id,
        orderNumber: orders.orderNumber,
        buyerEmail: orders.buyerEmail,
      });

    if (updated.length > 0) {
      await Promise.all(
        updated.map((row) =>
          notifySafely(
            this.logger,
            () =>
              this.notifications.statusChanged({
                orderNumber: row.orderNumber,
                buyerEmail: row.buyerEmail,
                status: 'processing',
              }),
            `Status mail for ${row.id}`,
          ),
        ),
      );

      this.logger.log(`Bulk processed ${updated.length} paid orders`);
    }

    return { processedCount: updated.length };
  }

  /**
   * Verifies the code the buyer shows at the counter and completes the order
   * atomically in one step. Accepts both `paid` and `processing` pickup orders
   * with case-insensitive, trimmed inputs because counter staff retype them off
   * a phone screen.
   */
  async verifyPickup(
    orderNumber: string,
    pickupCode: string,
  ): Promise<OrderDto> {
    const normalizedNumber = orderNumber.trim().toUpperCase();
    const code = pickupCode.trim().toUpperCase();

    const [updated] = await this.db
      .update(orders)
      .set({ status: 'completed', updatedAt: new Date() })
      .where(
        and(
          eq(orders.orderNumber, normalizedNumber),
          eq(orders.pickupCode, code),
          inArray(orders.status, ['paid', 'processing']),
          eq(orders.shippingMethod, 'pickup'),
        ),
      )
      .returning({ id: orders.id });

    if (!updated) {
      throw ApiException.notFound(
        'No paid or processing pickup order matches that number and code',
      );
    }

    const completed = await this.get(updated.id);
    await notifySafely(
      this.logger,
      () => this.notifications.statusChanged(completed),
      `Pickup mail for ${updated.id}`,
    );

    this.logger.log(`Verified pickup ${completed.orderNumber}`);

    return completed;
  }

  /**
   * Cancels an order in `pending_payment`, `paid`, or `processing` status.
   * When the order was already paid, ready-stock quantities are restored
   * atomically in the same transaction and the pickup code is cleared so it
   * can no longer be presented at the counter. Pre-order lines never touched
   * warehouse stock and are skipped. `paidAt` and any paid receipt file are
   * preserved as refund/audit evidence; unpaid cancellations remove their
   * unconfirmed receipt file.
   */
  async cancel(orderId: string, reason: string): Promise<OrderDto> {
    const { previousStatus, receiptKey } = await this.db.transaction(
      async (tx) => {
        await tx.execute(sql`set local lock_timeout = '8s'`);

        const [order] = await tx
          .execute<{
            id: string;
            status: string;
            receiptStorageKey: string | null;
          }>(
            sql`
        select id, status, receipt_storage_key as "receiptStorageKey" from orders
        where id = ${orderId}
        limit 1 for update
      `,
          )
          .then((result) => result.rows);

        if (!order) {
          throw ApiException.notFound(`No order with the id ${orderId}`);
        }

        const status = order.status as OrderStatus;

        if (!ALLOWED_TRANSITIONS[status].includes('cancelled')) {
          throw ApiException.conflict(
            `An order that is ${order.status} cannot be cancelled`,
          );
        }

        const now = new Date();
        const flipped = await tx
          .update(orders)
          .set({
            status: 'cancelled',
            cancelledAt: now,
            cancelledReason: reason,
            pickupCode: null,
            updatedAt: now,
          })
          .where(and(eq(orders.id, orderId), eq(orders.status, status)))
          .returning({ id: orders.id });

        if (flipped.length === 0) {
          throw ApiException.conflict(
            'This order changed while cancelling, nothing was done',
          );
        }

        if (status === 'paid' || status === 'processing') {
          const lines = await tx
            .select({
              variantId: orderItems.variantId,
              quantity: orderItems.quantity,
              saleType: orderItems.saleType,
            })
            .from(orderItems)
            .where(eq(orderItems.orderId, orderId));

          for (const line of lines) {
            if (line.saleType === 'preorder' || line.variantId === null) {
              continue;
            }

            await tx
              .update(productVariants)
              .set({
                stock: sql`${productVariants.stock} + ${line.quantity}`,
                updatedAt: now,
              })
              .where(eq(productVariants.id, line.variantId));
          }
        }

        return {
          previousStatus: status,
          receiptKey: order.receiptStorageKey ?? null,
        };
      },
    );

    if (previousStatus === 'pending_payment' && receiptKey !== null) {
      await this.db
        .update(orders)
        .set({ receiptStorageKey: null, updatedAt: new Date() })
        .where(eq(orders.id, orderId));

      await this.ordersService.deleteReceiptFile(receiptKey);
    }

    const cancelled = await this.get(orderId);
    await notifySafely(
      this.logger,
      () => this.notifications.cancelled(cancelled),
      `Cancellation mail for ${orderId}`,
    );

    this.logger.log(
      `Cancelled ${cancelled.orderNumber} (was ${previousStatus}) by admin`,
    );

    return cancelled;
  }
}
