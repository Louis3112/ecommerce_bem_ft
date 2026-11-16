import { UsersService } from '@/features/users/users.service.js';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { cartItems } from '@/platform/database/schema/cart-items.js';
import { carts } from '@/platform/database/schema/carts.js';
import { idempotencyKeys } from '@/platform/database/schema/idempotency-keys.js';
import { orderItems } from '@/platform/database/schema/order-items.js';
import type {
  OrderRow,
  OrderStatus,
} from '@/platform/database/schema/orders.js';
import { orders } from '@/platform/database/schema/orders.js';
import { productImages } from '@/platform/database/schema/product-images.js';
import { productVariants } from '@/platform/database/schema/product-variants.js';
import { products } from '@/platform/database/schema/products.js';
import { notifySafely } from '@/platform/notifications/notify-safely.js';
import { PakasirService } from '@/platform/payments/pakasir/pakasir.service.js';
import type { PaymentMethod } from '@/platform/payments/payment-providers.js';
import {
  MANUAL_PROVIDER,
  toPaymentMethod,
} from '@/platform/payments/payment-providers.js';
import { PaymentRegistry } from '@/platform/payments/payment-registry.js';
import { SettingsService } from '@/platform/settings/settings.service.js';
import type { FileStorage } from '@/platform/storage/file-storage.interface.js';
import { FILE_STORAGE } from '@/platform/storage/file-storage.interface.js';
import { receiptKey } from '@/platform/storage/image-upload.js';
import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import type { OrderId, UserId } from '@/shared/auth/entity-id.js';
import { toOrderId, toUserId } from '@/shared/auth/entity-id.js';
import { ApiException } from '@/shared/http/exception.js';
import type { ApiErrorDetailDto } from '@/shared/http/response.dto.js';
import type { PaginatedData } from '@/shared/pagination/pagination.dto.js';
import { paginate } from '@/shared/pagination/pagination.dto.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  and,
  asc,
  desc,
  eq,
  gt,
  inArray,
  isNotNull,
  lte,
  sql,
} from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { DeliveryZonesService } from './delivery-zones.service.js';
import type {
  CheckoutDto,
  OrderDto,
  OrderItemDto,
  OrderQueryDto,
  OrderSummaryDto,
  PaymentInstructionsDto,
} from './dto/order.dto.js';
import { OrderNotificationsService } from './order-notifications.service.js';
import { formatOrderNumber } from './order-number.js';
import { VouchersService } from './vouchers.service.js';

interface CartLine {
  variantId: string;
  quantity: number;
  unitPrice: number;
  stock: number;
  productName: string;
  productSlug: string;
  variantSku: string;
  size: string | null;
  color: string | null;
  model: string | null;
  productStatus: string;
}

function asPaymentAction(value: unknown): Record<string, string> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] =>
      typeof entry[0] === 'string' && typeof entry[1] === 'string',
  );
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly config: ConfigService,
    private readonly users: UsersService,
    private readonly settings: SettingsService,
    private readonly vouchers: VouchersService,
    private readonly zones: DeliveryZonesService,
    private readonly notifications: OrderNotificationsService,
    private readonly payments: PaymentRegistry,
    private readonly pakasir: PakasirService,
    @Inject(FILE_STORAGE) private readonly storage: FileStorage,
  ) {}

  /**
   * Turns the caller's cart into an order. Stock is checked, not reserved: the
   * decision for this store is that payment confirmation decrements it, so an
   * order can be accepted and later turn out to be unfulfillable. The check here
   * catches the obvious case early instead of pretending to hold inventory.
   */
  async checkout(
    user: AuthenticatedUser,
    input: CheckoutDto,
    idempotencyKey?: string,
  ): Promise<OrderDto> {
    const account = await this.users.requireById(user.id);
    const userId = toUserId(user.id);

    if (!(await this.settings.checkoutEnabled())) {
      throw ApiException.serviceUnavailable(
        'Checkout is paused, the store will reopen soon',
      );
    }

    if (
      (await this.settings.requireEmailVerification()) &&
      account.emailVerifiedAt === null
    ) {
      throw ApiException.forbidden(
        'Verify your email before checking out, the link is in your inbox',
      );
    }

    if (idempotencyKey !== undefined) {
      const replayed = await this.findIdempotentOrder(userId, idempotencyKey);

      if (replayed) {
        return replayed;
      }
    }

    const zone = await this.resolveZone(input);
    const paymentMethod = await this.resolvePaymentMethod(input.paymentMethod);
    let gatewayFee = 0;

    const orderId = await this.db.transaction(async (tx) => {
      if (idempotencyKey !== undefined) {
        const claimed = await this.claimIdempotencyKey(
          tx,
          userId,
          idempotencyKey,
        );

        if (!claimed) {
          return null;
        }
      }

      const [cart] = await tx
        .select({ id: carts.id })
        .from(carts)
        .where(eq(carts.userId, user.id))
        .limit(1);

      if (!cart) {
        throw ApiException.conflict('Your cart is empty');
      }

      const lines = await tx
        .select({
          variantId: productVariants.id,
          quantity: cartItems.quantity,
          variantPrice: productVariants.price,
          stock: productVariants.stock,
          productName: products.name,
          productSlug: products.slug,
          variantSku: productVariants.sku,
          size: productVariants.size,
          color: productVariants.color,
          model: productVariants.model,
          productStatus: products.status,
          basePrice: products.basePrice,
        })
        .from(cartItems)
        .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
        .innerJoin(products, eq(products.id, productVariants.productId))
        .where(eq(cartItems.cartId, cart.id))
        .orderBy(asc(cartItems.createdAt));

      if (lines.length === 0) {
        throw ApiException.conflict('Your cart is empty');
      }

      const problems = lines
        .filter(
          (line) =>
            line.productStatus !== 'published' || line.quantity > line.stock,
        )
        .map<ApiErrorDetailDto>((line) => ({
          field: line.variantSku,
          message:
            line.productStatus !== 'published'
              ? `${line.productName} is no longer available`
              : `Only ${line.stock} left of ${line.productName}`,
        }));

      if (problems.length > 0) {
        throw ApiException.conflict(
          'Some items in the cart are no longer available',
          problems,
        );
      }

      const resolved: CartLine[] = lines.map((line) => ({
        variantId: line.variantId,
        quantity: line.quantity,
        unitPrice: line.variantPrice ?? line.basePrice,
        stock: line.stock,
        productName: line.productName,
        productSlug: line.productSlug,
        variantSku: line.variantSku,
        size: line.size,
        color: line.color,
        model: line.model,
        productStatus: line.productStatus,
      }));

      const subtotal = resolved.reduce(
        (total, line) => total + line.unitPrice * line.quantity,
        0,
      );

      const voucher =
        input.voucherCode === undefined
          ? null
          : await this.vouchers.resolveIn(tx, input.voucherCode, subtotal);
      const discountAmount = voucher?.discountAmount ?? 0;

      const sequenced = await tx.execute<{ value: number }>(
        sql`select nextval('order_number_seq')::int as value`,
      );
      const sequenceValue = sequenced.rows[0]?.value ?? 1;

      const [created] = await tx
        .insert(orders)
        .values({
          orderNumber: formatOrderNumber(sequenceValue),
          userId: account.id,
          buyerEmail: account.email,
          buyerName: account.name,
          shippingMethod: input.shippingMethod,
          paymentMethod,
          deliveryZoneId: zone?.id ?? null,
          deliveryZoneName: zone?.name ?? null,
          shippingFee: zone?.fee ?? 0,
          recipientName: input.recipientName ?? null,
          recipientPhone: input.recipientPhone ?? null,
          address: input.address ?? null,
          note: input.note ?? null,
          subtotal,
          discountAmount,
          voucherCode: voucher?.code ?? null,
          gatewayFee,
          total: subtotal - discountAmount + (zone?.fee ?? 0) + gatewayFee,
        })
        .returning({ id: orders.id });

      if (!created) {
        throw new Error('insert into orders returned no row');
      }

      const gatewayMethod = PakasirService.splitMethod(paymentMethod);

      if (gatewayMethod) {
        if (!this.pakasir.isConfigured()) {
          throw ApiException.serviceUnavailable(
            'Payment gateway is not configured, choose manual transfer',
          );
        }

        const baseTotal = subtotal - discountAmount + (zone?.fee ?? 0);
        gatewayFee = await this.pakasir.feeFor(gatewayMethod, baseTotal);
        const total = baseTotal + gatewayFee;
        const orderNumber = formatOrderNumber(sequenceValue);

        try {
          const { txnId, action } = await this.pakasir.initiateIn(
            tx,
            created.id,
            orderNumber,
            gatewayMethod,
            total,
          );

          const gatewayAction: Record<string, string> = Object.fromEntries(
            Object.entries(action).filter(
              (entry): entry is [string, string] =>
                typeof entry[1] === 'string',
            ),
          );

          await tx
            .update(orders)
            .set({ paymentAction: gatewayAction, updatedAt: new Date() })
            .where(eq(orders.id, created.id));

          this.logger.log(
            `Gateway ${gatewayMethod} initiated for ${orderNumber} txn=${txnId}`,
          );
        } catch (error) {
          if (error instanceof ApiException) {
            throw error;
          }

          this.logger.warn(
            `Gateway ${gatewayMethod} failed for ${orderNumber}: ${(error as Error).message}`,
          );
          throw ApiException.serviceUnavailable(
            `Payment gateway is unreachable: ${(error as Error).message}`,
          );
        }
      }

      await tx.insert(orderItems).values(
        resolved.map((line) => ({
          orderId: created.id,
          variantId: line.variantId,
          productName: line.productName,
          productSlug: line.productSlug,
          variantSku: line.variantSku,
          size: line.size,
          color: line.color,
          model: line.model,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          lineTotal: line.unitPrice * line.quantity,
        })),
      );

      await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));

      if (voucher) {
        await this.vouchers.consumeIn(tx, voucher.code);
      }

      if (idempotencyKey !== undefined) {
        await tx
          .update(idempotencyKeys)
          .set({ orderId: created.id })
          .where(
            and(
              eq(idempotencyKeys.userId, user.id),
              eq(idempotencyKeys.key, idempotencyKey),
            ),
          );
      }

      return created.id;
    });

    if (orderId === null) {
      const winner =
        idempotencyKey === undefined
          ? null
          : await this.findIdempotentOrder(userId, idempotencyKey);

      if (!winner) {
        throw ApiException.conflict('This checkout is already in progress');
      }

      return winner;
    }

    const order = await this.getOwnOrder(user.id, orderId);

    await notifySafely(
      this.logger,
      () => this.notifications.orderPlaced(order),
      `Placed mail for ${order.orderNumber}`,
    );

    this.logger.log(
      `Placed ${order.orderNumber} via ${order.paymentMethod} total ${order.total}`,
    );

    return order;
  }

  private async findIdempotentOrder(
    userId: UserId,
    key: string,
  ): Promise<OrderDto | null> {
    const [row] = await this.db
      .select({ orderId: idempotencyKeys.orderId })
      .from(idempotencyKeys)
      .where(
        and(
          eq(idempotencyKeys.userId, userId),
          eq(idempotencyKeys.key, key),
          gt(idempotencyKeys.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!row?.orderId) {
      return null;
    }

    try {
      return await this.getOwnOrder(userId, row.orderId);
    } catch {
      return null;
    }
  }

  private async claimIdempotencyKey(
    tx: Pick<Database, 'insert' | 'delete'>,
    userId: UserId,
    key: string,
  ): Promise<boolean> {
    await tx
      .delete(idempotencyKeys)
      .where(
        and(
          eq(idempotencyKeys.userId, userId),
          eq(idempotencyKeys.key, key),
          lte(idempotencyKeys.expiresAt, new Date()),
        ),
      );

    const claimed = await tx
      .insert(idempotencyKeys)
      .values({
        userId,
        key,
        orderId: null,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      })
      .onConflictDoNothing({
        target: [idempotencyKeys.userId, idempotencyKeys.key],
      })
      .returning({ id: idempotencyKeys.id });

    return claimed.length > 0;
  }

  async listOwnOrders(
    userId: string,
    query: OrderQueryDto,
  ): Promise<PaginatedData<OrderSummaryDto>> {
    const conditions = [eq(orders.userId, userId)];

    if (query.status !== undefined) {
      conditions.push(eq(orders.status, query.status));
    }

    const where = and(...conditions);

    const rows = await this.db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        total: orders.total,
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

    const itemCounts = await this.itemCountsFor(
      rows.map((row) => toOrderId(row.id)),
    );

    return paginate(
      rows.map((row) => ({
        ...row,
        itemCount: itemCounts.get(row.id) ?? 0,
        createdAt: row.createdAt.toISOString(),
      })),
      counted?.total ?? 0,
      query,
    );
  }

  /**
   * Grouped rather than a correlated subquery in the select list, where the
   * interpolated columns come out unqualified and `"id"` binds to the inner
   * table instead of the outer one.
   */
  async itemCountsFor(orderIds: OrderId[]): Promise<Map<string, number>> {
    if (orderIds.length === 0) {
      return new Map();
    }

    const rows = await this.db
      .select({
        orderId: orderItems.orderId,
        itemCount: sql<number>`sum(${orderItems.quantity})::int`,
      })
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds))
      .groupBy(orderItems.orderId);

    return new Map(rows.map((row) => [row.orderId, row.itemCount]));
  }

  async getOwnOrder(userId: string, orderId: string): Promise<OrderDto> {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
      .limit(1);

    if (!order) {
      throw ApiException.notFound(`No order with the id ${orderId}`);
    }

    return this.toOrderDto(order);
  }

  /**
   * Only while unpaid: cancelling a paid order is an admin action, because it has
   * to return stock that the payment confirmation already took.
   */
  async cancelOwnOrder(
    userId: string,
    orderId: string,
    reason?: string,
  ): Promise<OrderDto> {
    const [order] = await this.db
      .select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
      .limit(1);

    if (!order) {
      throw ApiException.notFound(`No order with the id ${orderId}`);
    }

    if (order.status !== 'pending_payment') {
      throw ApiException.conflict(
        `An order that is ${order.status} can only be cancelled by the store`,
      );
    }

    const cancelled = await this.cancelUnpaid(
      toOrderId(orderId),
      reason ?? 'Dibatalkan oleh pembeli',
    );

    if (!cancelled) {
      throw ApiException.conflict(
        'This order is no longer waiting for payment',
      );
    }

    return this.getOwnOrder(userId, orderId);
  }

  /**
   * The one node every cancellation funnels through: buyer, admin-unpaid and
   * sweep. Moves the row under a status predicate so racers cannot both win,
   * deletes the receipt file so dead orders keep no transfer photos, and
   * mails the buyer. The admin-paid path does not enter here: returning stock
   * is a different node, owned by `OrdersAdminService.cancel`.
   */
  async cancelUnpaid(orderId: OrderId, reason: string): Promise<boolean> {
    const updated = await this.db
      .update(orders)
      .set({
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledReason: reason,
        updatedAt: new Date(),
      })
      .where(and(eq(orders.id, orderId), eq(orders.status, 'pending_payment')))
      .returning({
        id: orders.id,
        receiptStorageKey: orders.receiptStorageKey,
      });

    const [row] = updated;

    if (!row) {
      return false;
    }

    if (row.receiptStorageKey !== null) {
      await this.db
        .update(orders)
        .set({ receiptStorageKey: null, updatedAt: new Date() })
        .where(eq(orders.id, row.id));

      await this.deleteReceiptFile(row.receiptStorageKey);
    }

    const cancelled = await this.getById(toOrderId(row.id));
    await notifySafely(
      this.logger,
      () => this.notifications.cancelled(cancelled, false),
      `Cancellation mail for ${orderId}`,
    );

    this.logger.log(`Cancelled ${cancelled.orderNumber} unpaid`);

    return true;
  }

  async getById(orderId: OrderId): Promise<OrderDto> {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      throw ApiException.notFound(`No order with the id ${orderId}`);
    }

    return this.toOrderDto(order);
  }

  async notifyNudge(orderId: OrderId, hoursLeft: number): Promise<void> {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order || order.receiptUrl !== null) {
      return;
    }

    await notifySafely(
      this.logger,
      async () =>
        this.notifications.paymentNudge(
          await this.toOrderDto(order),
          hoursLeft,
        ),
      `Nudge mail for ${orderId}`,
    );
  }

  /**
   * Stores the buyer's transfer proof. Only while unpaid: a receipt on a paid
   * order answers a question nobody asked, and on a cancelled one it would
   * outlive the order it was meant to save.
   */
  async uploadReceipt(
    userId: string,
    orderId: string,
    file: { buffer: Buffer; mimetype: string },
  ): Promise<OrderDto> {
    const [order] = await this.db
      .select({
        id: orders.id,
        status: orders.status,
        receiptStorageKey: orders.receiptStorageKey,
      })
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
      .limit(1);

    if (!order) {
      throw ApiException.notFound(`No order with the id ${orderId}`);
    }

    if (order.status !== 'pending_payment') {
      throw ApiException.conflict(
        `An order that is ${order.status} no longer needs a receipt`,
      );
    }

    const stored = await this.storage.put({
      key: receiptKey(file.mimetype, randomUUID()),
      body: file.buffer,
      contentType: file.mimetype,
    });

    const attached = await this.db
      .update(orders)
      .set({
        receiptUrl: stored.url,
        receiptStorageKey: stored.key,
        receiptUploadedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(orders.id, orderId), eq(orders.status, 'pending_payment')))
      .returning({ id: orders.id });

    if (attached.length === 0) {
      await this.storage.remove(stored.key);
      throw ApiException.conflict(
        'This order stopped waiting for payment, the receipt was discarded',
      );
    }

    if (order.receiptStorageKey !== null) {
      await this.storage.remove(order.receiptStorageKey);
    }

    const updated = await this.getOwnOrder(userId, orderId);
    await notifySafely(
      this.logger,
      () => this.notifications.receiptReceived(updated),
      `Receipt mail for ${orderId}`,
    );

    this.logger.log(`Receipt attached to ${updated.orderNumber}`);

    return updated;
  }

  /**
   * Deletes files no live row references, receipts and product images alike.
   * Runs on the sweep tick so no new infrastructure is needed: orphan cleanup
   * rides an existing cron rather than owning one. Returns the deleted count
   * for the log line.
   */
  private lastPruneCheck: { at: number; maxUpdated: string | null } | null =
    null;

  async pruneOrphanedFiles(): Promise<number> {
    const [latestOrder] = await this.db
      .select({ updatedAt: orders.updatedAt })
      .from(orders)
      .orderBy(desc(orders.updatedAt))
      .limit(1);
    const [latestImage] = await this.db
      .select({ createdAt: productImages.createdAt })
      .from(productImages)
      .orderBy(desc(productImages.createdAt))
      .limit(1);

    const maxUpdated =
      [latestOrder?.updatedAt, latestImage?.createdAt]
        .filter((d): d is Date => d !== undefined)
        .map((d) => d.toISOString())
        .sort()
        .at(-1) ?? null;

    if (
      this.lastPruneCheck !== null &&
      this.lastPruneCheck.maxUpdated === maxUpdated
    ) {
      return 0;
    }

    this.lastPruneCheck = { at: Date.now(), maxUpdated };

    const [receipts, images] = await Promise.all([
      this.db
        .select({ key: orders.receiptStorageKey })
        .from(orders)
        .where(isNotNull(orders.receiptStorageKey)),
      this.db
        .select({ key: productImages.storageKey })
        .from(productImages)
        .where(isNotNull(productImages.storageKey)),
    ]);

    const referenced = new Set(
      [...receipts, ...images]
        .map((row) => row.key)
        .filter((key) => key !== null),
    );

    const [receiptFiles, imageFiles] = await Promise.all([
      this.storage.list('receipts/'),
      this.storage.list('products/'),
    ]);

    let deleted = 0;

    for (const key of [...receiptFiles, ...imageFiles]) {
      if (!referenced.has(key)) {
        await this.storage.remove(key);
        deleted += 1;
      }
    }

    return deleted;
  }

  async deleteReceiptFile(key: string): Promise<void> {
    await this.storage.remove(key);
  }

  /**
   * Present only while a manual order waits for payment, and only when
   * configured. Gateway orders never carry transfer details: their next step
   * comes from the provider, not from a bank account.
   */
  async paymentInstructions(
    status: OrderStatus,
    paymentMethod: PaymentMethod,
  ): Promise<PaymentInstructionsDto | null> {
    if (status !== 'pending_payment' || paymentMethod !== MANUAL_PROVIDER) {
      return null;
    }

    const bank = await this.settings.manualBank();

    if (!bank) {
      return null;
    }

    const instructions = this.config.get<string>('PAYMENT_INSTRUCTIONS');

    return {
      bankName: bank.bankName,
      accountNumber: bank.accountNumber,
      accountName: bank.accountName,
      ...(instructions === undefined || instructions === ''
        ? {}
        : { instructions }),
    };
  }

  async toOrderDto(order: OrderRow): Promise<OrderDto> {
    const items = await this.db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .orderBy(asc(orderItems.createdAt));

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      shippingMethod: order.shippingMethod,
      deliveryZoneName: order.deliveryZoneName,
      shippingFee: order.shippingFee,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      voucherCode: order.voucherCode,
      gatewayFee: order.gatewayFee,
      total: order.total,
      recipientName: order.recipientName,
      recipientPhone: order.recipientPhone,
      address: order.address,
      note: order.note,
      buyerEmail: order.buyerEmail,
      buyerName: order.buyerName,
      paidAt: order.paidAt?.toISOString() ?? null,
      cancelledAt: order.cancelledAt?.toISOString() ?? null,
      cancelledReason: order.cancelledReason,
      paymentMethod: toPaymentMethod(order.paymentMethod),
      paymentReference: order.paymentReference,
      receiptUrl: order.receiptUrl,
      receiptUploadedAt: order.receiptUploadedAt?.toISOString() ?? null,
      pickupCode: order.pickupCode,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      items: items.map<OrderItemDto>((item) => ({
        productName: item.productName,
        productSlug: item.productSlug,
        variantSku: item.variantSku,
        size: item.size,
        color: item.color,
        model: item.model,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
      })),
      paymentInstructions: await this.paymentInstructions(
        order.status,
        toPaymentMethod(order.paymentMethod),
      ),
      paymentAction:
        order.status === 'pending_payment'
          ? asPaymentAction(order.paymentAction)
          : null,
    };
  }

  private async resolvePaymentMethod(
    requested?: string,
  ): Promise<PaymentMethod> {
    const enabled = await this.payments.enabled();
    const wanted = requested?.trim() === '' ? undefined : requested?.trim();
    const method = toPaymentMethod(wanted ?? MANUAL_PROVIDER);

    if (!enabled.includes(method)) {
      throw ApiException.badRequest(
        `Payment method "${method}" is not available, choose one of: ${enabled.join(', ')}`,
      );
    }

    return method;
  }

  private async resolveZone(
    input: CheckoutDto,
  ): Promise<{ id: string; name: string; fee: number } | undefined> {
    if (input.shippingMethod === 'pickup') {
      return undefined;
    }

    if (!(await this.settings.deliveryEnabled())) {
      throw ApiException.badRequest(
        'Delivery is turned off, choose pickup instead',
      );
    }

    const zone = await this.zones.findActive(input.deliveryZoneId ?? '');

    if (!zone) {
      throw ApiException.badRequest(
        'That delivery zone does not exist or is not active',
      );
    }

    return { id: zone.id, name: zone.name, fee: zone.fee };
  }
}
