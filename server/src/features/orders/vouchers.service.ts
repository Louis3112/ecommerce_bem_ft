import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gt, isNull, lte, or, sql } from 'drizzle-orm';
import { ApiException } from '@/shared/http/exception.js';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { vouchers } from '@/platform/database/schema/vouchers.js';
import type { VoucherRow } from '@/platform/database/schema/vouchers.js';

export interface ResolvedVoucher {
  code: string;
  discountAmount: number;
}

@Injectable()
export class VouchersService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async resolveIn(
    db: Pick<Database, 'select'>,
    code: string,
    subtotal: number,
  ): Promise<ResolvedVoucher> {
    const normalized = code.trim().toUpperCase();

    if (normalized === '') {
      throw ApiException.badRequest('Voucher code must not be empty');
    }

    const [voucher] = await db
      .select()
      .from(vouchers)
      .where(eq(vouchers.code, normalized))
      .limit(1);

    if (!voucher || !voucher.isActive) {
      throw ApiException.notFound(`No voucher with the code "${normalized}"`);
    }

    const now = new Date();

    if (
      (voucher.startsAt !== null && voucher.startsAt > now) ||
      (voucher.endsAt !== null && voucher.endsAt <= now)
    ) {
      throw ApiException.conflict(`Voucher "${normalized}" is not active now`);
    }

    if (voucher.maxUses !== null && voucher.usedCount >= voucher.maxUses) {
      throw ApiException.conflict(`Voucher "${normalized}" is used up`);
    }

    if (subtotal < voucher.minSubtotal) {
      throw ApiException.conflict(
        `Voucher "${normalized}" needs a subtotal of at least ${voucher.minSubtotal}`,
      );
    }

    const discountAmount =
      voucher.percentOff !== null
        ? Math.floor((subtotal * voucher.percentOff) / 100)
        : Math.min(voucher.amountOff ?? 0, subtotal);

    return { code: voucher.code, discountAmount };
  }

  async consumeIn(db: Pick<Database, 'update'>, code: string): Promise<void> {
    const now = new Date();
    const updated = await db
      .update(vouchers)
      .set({
        usedCount: sql`${vouchers.usedCount} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(vouchers.code, code),
          eq(vouchers.isActive, true),
          or(isNull(vouchers.startsAt), lte(vouchers.startsAt, now)),
          or(isNull(vouchers.endsAt), gt(vouchers.endsAt, now)),
          or(
            isNull(vouchers.maxUses),
            gt(vouchers.maxUses, vouchers.usedCount),
          ),
        ),
      )
      .returning({ id: vouchers.id });

    if (updated.length === 0) {
      throw ApiException.conflict(`Voucher "${code}" is no longer available`);
    }
  }

  async list(): Promise<VoucherRow[]> {
    return this.db.select().from(vouchers).orderBy(vouchers.createdAt);
  }

  async create(values: {
    code: string;
    percentOff?: number;
    amountOff?: number;
    minSubtotal?: number;
    maxUses?: number;
    startsAt?: Date;
    endsAt?: Date;
  }): Promise<VoucherRow> {
    const [created] = await this.db
      .insert(vouchers)
      .values({
        code: values.code.trim().toUpperCase(),
        percentOff: values.percentOff ?? null,
        amountOff: values.amountOff ?? null,
        minSubtotal: values.minSubtotal ?? 0,
        maxUses: values.maxUses ?? null,
        startsAt: values.startsAt ?? null,
        endsAt: values.endsAt ?? null,
      })
      .returning();

    if (!created) {
      throw new Error('insert into vouchers returned no row');
    }

    return created;
  }

  async setActive(id: string, isActive: boolean): Promise<VoucherRow> {
    const [updated] = await this.db
      .update(vouchers)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(vouchers.id, id))
      .returning();

    if (!updated) {
      throw ApiException.notFound(`No voucher with the id ${id}`);
    }

    return updated;
  }

  async remove(id: string): Promise<void> {
    const [deleted] = await this.db
      .delete(vouchers)
      .where(eq(vouchers.id, id))
      .returning({ id: vouchers.id });

    if (!deleted) {
      throw ApiException.notFound(`No voucher with the id ${id}`);
    }
  }
}
