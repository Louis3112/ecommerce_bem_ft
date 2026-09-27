import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { orders } from '@/platform/database/schema/orders.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq } from 'drizzle-orm';
import { MANUAL_PROVIDER } from '../payment-providers.js';
import {
  cancelTransaction,
  createTransaction,
  normalizePakasirMethod,
  paymentFee,
  type PakasirConfig,
  type PakasirMethod,
  type PakasirWebhook,
} from './pakasir.client.js';

/**
 * Pakasir gateway behind the PaymentRegistry seam.
 *
 * Provider names on the wire are `pakasir:{method}`, e.g. `pakasir:qris`.
 * The registry's enabled list carries these strings; checkout splits the
 * prefix and validates the method part here.
 *
 * Money flow per order (references below):
 * - checkout stores paymentMethod + total, then initiate() creates the
 *   Pakasir transaction and writes paymentReference = txn_id.
 * - buyer pays out of band; Pakasir POSTs the webhook on success.
 * - webhook handler flips pending_payment to paid through the same guarded
 *   path as manual confirm-payment, matched on txn_id, never order number.
 */
@Injectable()
export class PakasirService {
  private readonly logger = new Logger(PakasirService.name);
  private feeCache: {
    amount: number;
    fees: Record<string, number>;
    at: number;
  } | null = null;

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly config: ConfigService,
  ) {}

  /** Provider names this gateway offers: the hosted link only. */
  static providerNames(): string[] {
    // Reference: https://pakasir.com/p/create-transaction, Metode pembayaran.
    return ['pakasir:payment_link'];
  }

  /**
   * Fee for one method at one amount, cached 10 minutes. The table is
   * amount-dependent (QRIS percentage), so the cache key includes it.
   * Fail-open: a fee-table outage must not block checkout, the buyer just
   * sees no fee line and pays the base total.
   *
   * Reference: https://pakasir.com/p/fee-calculator, Endpoint.
   */
  async feeFor(method: PakasirMethod, amount: number): Promise<number> {
    const now = Date.now();

    if (!this.feeCache || this.feeCache.amount !== amount) {
      try {
        const fees = await paymentFee(amount);
        this.feeCache = { amount, fees, at: now };
      } catch (error) {
        this.logger.warn(`Fee table unreachable: ${(error as Error).message}`);
        return 0;
      }
    } else if (now - this.feeCache.at > 10 * 60 * 1000) {
      try {
        const fees = await paymentFee(amount);
        this.feeCache = { amount, fees, at: now };
      } catch (error) {
        this.logger.warn(
          `Fee table unreachable, keeping stale fees: ${(error as Error).message}`,
        );
      }
    }

    return this.feeCache?.fees[method] ?? 0;
  }

  static splitMethod(paymentMethod: string): PakasirMethod | null {
    const [prefix, method] = paymentMethod.split(':');

    if (prefix !== 'pakasir' || !method) {
      return null;
    }

    return normalizePakasirMethod(method);
  }

  isConfigured(): boolean {
    return (
      (this.config.get<string>('PAKASIR_SLUG') ?? '') !== '' &&
      (this.config.get<string>('PAKASIR_API_KEY') ?? '') !== ''
    );
  }

  publicConfig(): PakasirConfig | null {
    const slug = this.config.get<string>('PAKASIR_SLUG') ?? '';
    const apiKey = this.config.get<string>('PAKASIR_API_KEY') ?? '';

    if (slug === '' || apiKey === '') {
      return null;
    }

    return {
      slug,
      apiKey,
      webhookSecret: this.config.get<string>('PAKASIR_WEBHOOK_SECRET') ?? '',
    };
  }

  private cfg(): PakasirConfig {
    return {
      slug: this.config.getOrThrow<string>('PAKASIR_SLUG'),
      apiKey: this.config.getOrThrow<string>('PAKASIR_API_KEY'),
      webhookSecret: this.config.get<string>('PAKASIR_WEBHOOK_SECRET') ?? '',
    };
  }

  /**
   * Creates the Pakasir transaction for an already-stored order and records
   * txn_id as paymentReference. Called once per order right after insert;
   * Pakasir's own find-or-create (reference: https://pakasir.com/p/create-transaction,
   * API section) makes a retry with the same order id return the same txn.
   */
  async initiate(
    orderId: string,
    orderNumber: string,
    method: PakasirMethod,
    amount: number,
  ): Promise<{ txnId: string; action: Record<string, string | undefined> }> {
    return this.initiateIn(this.db, orderId, orderNumber, method, amount);
  }

  async initiateIn(
    db: Pick<Database, 'update'>,
    orderId: string,
    orderNumber: string,
    method: PakasirMethod,
    amount: number,
  ): Promise<{ txnId: string; action: Record<string, string | undefined> }> {
    const txn = await createTransaction(
      this.cfg(),
      orderNumber,
      method,
      amount,
    );

    if (txn.total_payment !== undefined && txn.total_payment !== amount) {
      this.logger.warn(
        `Fee drift on ${orderNumber}: ours ${amount}, provider ${txn.total_payment}`,
      );
    }

    await db
      .update(orders)
      .set({
        paymentReference: txn.txn_id,
        providerTotal: txn.total_payment ?? null,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, orderId));

    // Reference: https://pakasir.com/p/create-transaction, Response.
    // payment_link answers {txn_id, payment_link}; every other method
    // answers {txn_id, qr_string|va_number, expired_at, ...}.
    // The hosted page's "back to merchant" button follows browser history by
    // default; ?redirect= sends the buyer to their order instead. Skipped
    // when FRONTEND_URL is unset, the plain link still works.
    const frontend = (this.config.get<string>('FRONTEND_URL') ?? '').replace(
      /\/$/,
      '',
    );
    const paymentLink = txn.payment_link
      ? frontend !== ''
        ? `${txn.payment_link}?redirect=${encodeURIComponent(`${frontend}/orders?open=${orderId}`)}`
        : txn.payment_link
      : undefined;
    return {
      txnId: txn.txn_id,
      action: {
        ...(paymentLink ? { paymentLink } : {}),
        ...(txn.qr_string ? { qrString: txn.qr_string } : {}),
        ...(txn.va_number ? { vaNumber: txn.va_number } : {}),
        ...(txn.expired_at ? { expiredAt: txn.expired_at } : {}),
      },
    };
  }

  /**
   * Verifies a webhook call and returns the matched order id, or null when
   * the call must be ignored (bad secret, unknown txn, non-completed status,
   * amount mismatch). Never throws for untrusted input: an attacker probing
   * the endpoint learns nothing beyond a 200 answer.
   *
   * Reference: https://pakasir.com/p/webhook (X-Secret check, success-only
   * delivery, verify amount and order_id against our records).
   */
  async verifyWebhook(
    secret: string | undefined,
    payload: PakasirWebhook,
  ): Promise<{ orderId: string; amount: number } | null> {
    const expected = this.config.get<string>('PAKASIR_WEBHOOK_SECRET') ?? '';

    if (expected === '' || secret !== expected) {
      this.logger.debug(
        `Webhook rejected for ${payload.txn_id}: bad or missing secret`,
      );
      return null;
    }

    // Reference: https://pakasir.com/p/webhook. Delivery happens on success
    // only; anything else is ignored, never trusted as state.
    if (payload.status !== 'completed') {
      this.logger.debug(
        `Webhook ignored for ${payload.txn_id}: status ${payload.status}`,
      );
      return null;
    }

    const [order] = await this.db
      .select({
        id: orders.id,
        total: orders.total,
        providerTotal: orders.providerTotal,
        status: orders.status,
        paymentMethod: orders.paymentMethod,
      })
      .from(orders)
      .where(eq(orders.paymentReference, payload.txn_id))
      .limit(1);

    if (!order) {
      this.logger.debug(`Webhook ignored: unknown txn ${payload.txn_id}`);
      return null;
    }

    // Reference: https://pakasir.com/p/docs, section D (v1 webhook note,
    // still the correct advice on v2): match amount against our records.
    // Either total counts: ours, or the provider's frozen at initiate time.
    // A fee-table drift between the two must never strand a paid order.
    if (
      order.total !== payload.amount &&
      order.providerTotal !== payload.amount
    ) {
      this.logger.warn(
        `Amount mismatch on ${payload.txn_id}: ours ${order.total}, provider ${order.providerTotal}, paid ${payload.amount}`,
      );
      return null;
    }

    if (
      order.status !== 'pending_payment' ||
      order.paymentMethod === MANUAL_PROVIDER
    ) {
      this.logger.debug(
        `Webhook ignored for ${payload.txn_id}: order ${order.status}`,
      );
      return null;
    }

    return { orderId: order.id, amount: order.total };
  }

  /** Cancels the provider side when our order dies first. Best effort. */
  async cancelRemote(txnId: string): Promise<void> {
    try {
      // Reference: https://pakasir.com/p/cancel-transaction, Endpoint.
      await cancelTransaction(this.cfg(), txnId);
    } catch {
      return;
    }
  }
}
