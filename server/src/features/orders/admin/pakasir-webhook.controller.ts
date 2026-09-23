import { notifySafely } from '@/platform/notifications/notify-safely.js';
import { PakasirService } from '@/platform/payments/pakasir/pakasir.service.js';
import { Public } from '@/shared/auth/auth.decorators.js';
import { ApiStandardErrors } from '@/shared/http/response.decorators.js';
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Logger,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { OrderNotificationsService } from '../order-notifications.service.js';
import { OrdersAdminService } from './orders.service.js';

class PakasirWebhookDto {
  @IsString()
  txn_id!: string;

  @IsString()
  order_id!: string;

  @IsNumber()
  amount!: number;

  @IsOptional()
  is_sandbox?: boolean;

  @IsString()
  status!: string;

  @IsOptional()
  completed_at?: string | null;
}

/**
 * Pakasir success webhook. Public: Pakasir is the caller, verified by
 * X-Secret, not by our JWT.
 *
 * Reference: https://pakasir.com/p/webhook (must answer 200; delivery on
 * success only; X-Secret verification; verify amount + order_id).
 *
 * Every outcome answers 200, including garbage: retrying a rejected call
 * would only replay a decision already made.
 */
@ApiTags('payments')
@Controller('payments/pakasir')
export class PakasirWebhookController {
  private readonly logger = new Logger(PakasirWebhookController.name);

  constructor(
    private readonly pakasir: PakasirService,
    private readonly admin: OrdersAdminService,
    private readonly notifications: OrderNotificationsService,
  ) {}

  @Post('webhook')
  @Public()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Pakasir payment success webhook',
    description:
      'Verifies X-Secret, matches txn_id to a pending gateway order, and confirms payment through the same guarded path as the manual flow.',
  })
  @ApiStandardErrors()
  async webhook(
    @Headers('x-secret') secret: string | undefined,
    @Body() body: PakasirWebhookDto,
  ): Promise<{ ok: true }> {
    const matched = await this.pakasir.verifyWebhook(secret, {
      txn_id: body.txn_id,
      order_id: body.order_id,
      amount: body.amount,
      is_sandbox: body.is_sandbox ?? false,
      status: body.status,
      completed_at: body.completed_at ?? null,
    });

    if (!matched) {
      return { ok: true };
    }

    const paid = await this.admin.confirmPaymentIn(
      this.admin.db,
      matched.orderId,
      null,
    );

    if (paid) {
      const confirmed = await this.admin.get(matched.orderId);
      await notifySafely(this.logger, () =>
        this.notifications.paymentConfirmed(confirmed),
      );
    }

    return { ok: true };
  }
}
