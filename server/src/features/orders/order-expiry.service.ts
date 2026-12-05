import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { and, eq, isNull, lt } from 'drizzle-orm';
import { orders } from '@/platform/database/schema/orders.js';
import { OrdersService } from './orders.service.js';
import { SettingsService } from '@/platform/settings/settings.service.js';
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
    private readonly settings: SettingsService,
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
