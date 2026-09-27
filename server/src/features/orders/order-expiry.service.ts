import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { and, eq, gt, isNotNull, isNull, lt, ne, or } from 'drizzle-orm';
import { orders } from '@/platform/database/schema/orders.js';
import { OrdersService } from './orders.service.js';
import { OrdersAdminService } from './admin/orders.service.js';
import { SettingsService } from '@/platform/settings/settings.service.js';
import { PakasirService } from '@/platform/payments/pakasir/pakasir.service.js';
import { transactionStatus } from '@/platform/payments/pakasir/pakasir.client.js';
import { MANUAL_PROVIDER } from '@/platform/payments/payment-providers.js';
import { toOrderId } from '@/shared/auth/entity-id.js';

const NUDGE_BEFORE_HOURS = 2;

/**
 * Retires unpaid orders so the admin list does not collect them forever. The
 * expiry window is config, not a constant, because the plan was always that
 * the admin could change it from the dashboard; reading it here keeps one knob
 * for the sweep and the mail text together.
 */
@Injectable()
export class OrderExpiryService {
  private readonly logger = new Logger(OrderExpiryService.name);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly ordersService: OrdersService,
    private readonly adminOrders: OrdersAdminService,
    private readonly settings: SettingsService,
    private readonly pakasir: PakasirService,
  ) {}

  /**
   * Cancels unpaid orders older than the window and mails each buyer. Paid and
   * processing orders are never touched: they are no longer waiting, so their
   * stock legitimately belongs to them.
   */
  @Cron('*/15 * * * *')
  async expireUnpaidOrders(now: Date = new Date()): Promise<number> {
    const ttlHours = await this.settings.unpaidOrderTtlHours();
    const cutoff = new Date(now.getTime() - ttlHours * 60 * 60 * 1000);
    const nudgeCutoff = new Date(
      now.getTime() - (ttlHours - NUDGE_BEFORE_HOURS) * 60 * 60 * 1000,
    );

    const stale = await this.db
      .select({ id: orders.id })
      .from(orders)
      .where(
        and(eq(orders.status, 'pending_payment'), lt(orders.createdAt, cutoff)),
      )
      .orderBy(orders.createdAt)
      .limit(500);

    let expired = 0;

    for (const order of stale) {
      if (await this.expireOne(order.id, ttlHours)) {
        expired += 1;
      }
    }

    if (expired > 0) {
      this.logger.log(`Expired ${expired} unpaid orders`);
    }

    await this.nudgeUnpaid(now, nudgeCutoff, ttlHours);
    await this.reconcileGateway(now, nudgeCutoff);

    const pruned = await this.ordersService.pruneOrphanedFiles();

    if (pruned > 0) {
      this.logger.log(`Pruned ${pruned} orphaned files`);
    }

    return expired;
  }

  /**
   * Reminds buyers whose orders entered the final stretch of the window. The
   * `nudgeSentAt is null` predicate is the only dedupe: a crashed run that
   * mailed but failed to mark would resend, which is the safe direction.
   */
  private async nudgeUnpaid(
    now: Date,
    nudgeCutoff: Date,
    _ttlHours: number,
  ): Promise<void> {
    const due = await this.db
      .select({ id: orders.id })
      .from(orders)
      .where(
        and(
          eq(orders.status, 'pending_payment'),
          lt(orders.createdAt, nudgeCutoff),
          isNull(orders.nudgeSentAt),
          isNull(orders.receiptUrl),
        ),
      )
      .orderBy(orders.createdAt)
      .limit(500);

    let mailed = 0;

    for (const order of due) {
      const marked = await this.db
        .update(orders)
        .set({ nudgeSentAt: now })
        .where(and(eq(orders.id, order.id), isNull(orders.nudgeSentAt)))
        .returning({ id: orders.id });

      if (marked.length === 0) {
        continue;
      }

      try {
        await this.ordersService.notifyNudge(
          toOrderId(order.id),
          NUDGE_BEFORE_HOURS,
        );
        mailed += 1;
      } catch (error) {
        this.logger.warn(
          `Nudge mail for ${order.id} failed: ${(error as Error).message}`,
        );
      }
    }

    if (mailed > 0) {
      this.logger.log(`Nudged ${mailed} unpaid orders`);
    }
  }

  /**
   * Polls Pakasir for gateway orders nearing expiry and confirms the paid
   * ones before the sweep cancels them. Webhook is the fast path; this is
   * the safety net for lost webhooks and the only path when the server
   * has no public address for webhooks to reach. Recent pendings (last
   * 2 hours) are included so buyers see confirmation within one sweep
   * cycle instead of waiting until expiry. Skipped entirely when
   * unconfigured. One status call per order with a 4s gap: the documented
   * per-txn limit (reference: https://pakasir.com/p/transaction-status,
   * Rate Limit).
   */
  private async reconcileGateway(
    _now: Date,
    nudgeCutoff: Date,
    now: Date = new Date(),
  ): Promise<void> {
    if (!this.pakasir.isConfigured()) {
      return;
    }

    const cfg = this.pakasir.publicConfig();

    if (!cfg) {
      return;
    }

    const recentCutoff = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const due = await this.db
      .select({ id: orders.id, reference: orders.paymentReference })
      .from(orders)
      .where(
        and(
          eq(orders.status, 'pending_payment'),
          or(
            lt(orders.createdAt, nudgeCutoff),
            gt(orders.createdAt, recentCutoff),
          ),
          isNotNull(orders.paymentReference),
          ne(orders.paymentMethod, MANUAL_PROVIDER),
        ),
      )
      .orderBy(orders.createdAt)
      .limit(50);

    let rescued = 0;

    for (const order of due) {
      if (!order.reference) {
        continue;
      }

      try {
        const status = await transactionStatus(cfg, order.reference);

        if (status.status === 'completed') {
          const paid = await this.adminOrders.confirmPaymentIn(
            this.db,
            order.id,
            null,
          );

          if (paid) {
            rescued += 1;
          }
        }
      } catch (error) {
        this.logger.warn(
          `Reconcile ${order.id} failed: ${(error as Error).message}`,
        );
      }

      if (process.env.NODE_ENV !== 'test') {
        await new Promise((resolve) => setTimeout(resolve, 4100));
      }
    }

    if (rescued > 0) {
      this.logger.log(`Reconciled ${rescued} gateway orders`);
    }
  }

  /**
   * Cancels one order and mails its buyer. The race with a buyer cancelling
   * the same order is settled inside `cancelIfUnpaid`: only the first writer
   * moves the row, and the loser sends nothing because there is nothing to
   * announce.
   */
  private async expireOne(orderId: string, ttlHours: number): Promise<boolean> {
    return this.ordersService.cancelUnpaid(
      toOrderId(orderId),
      `Pembayaran tidak diterima dalam ${ttlHours} jam`,
    );
  }
}
