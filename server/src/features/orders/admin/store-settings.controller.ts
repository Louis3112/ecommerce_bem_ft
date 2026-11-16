import { Body, Controller, Get, Logger, Patch } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import { PaymentRegistry } from '@/platform/payments/payment-registry.js';
import { SettingsService } from '@/platform/settings/settings.service.js';
import {
  StoreSettingsDto,
  UpdateStoreSettingsDto,
} from '../dto/store-settings.dto.js';

@ApiTags('admin')
@Roles('admin')
@Controller('admin/settings')
export class StoreSettingsController {
  private readonly logger = new Logger(StoreSettingsController.name);

  constructor(
    private readonly settings: SettingsService,
    private readonly registry: PaymentRegistry,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Effective store settings, with env fallbacks' })
  @ApiDataResponse(StoreSettingsDto, { description: 'Current settings' })
  @ApiStandardErrors()
  async get(): Promise<StoreSettingsDto> {
    const values = await this.settings.all();
    const bank = await this.settings.manualBank();
    const pickup = await this.settings.pickupInfo();

    return {
      unpaidOrderTtlHours: values.unpaid_order_ttl_hours,
      passwordResetTtlMinutes: values.password_reset_ttl_minutes,
      paymentProviders: await this.registry.enabled(),
      checkoutEnabled: await this.settings.checkoutEnabled(),
      deliveryEnabled: await this.settings.deliveryEnabled(),
      requireEmailVerification: await this.settings.requireEmailVerification(),
      manualEnabled: await this.settings.manualEnabled(),
      manualBankName: bank?.bankName ?? null,
      manualAccountNumber: bank?.accountNumber ?? null,
      manualAccountName: bank?.accountName ?? null,
      pickupLocation: pickup.location,
      pickupHours: pickup.hours,
    };
  }

  @Patch()
  @ApiOperation({
    summary: 'Change the store settings',
    description:
      'Partial: only the fields sent are written. The next sweep and the next reset link use the new values.',
  })
  @ApiDataResponse(StoreSettingsDto, { description: 'Updated settings' })
  @ApiStandardErrors()
  async update(
    @Body() body: UpdateStoreSettingsDto,
  ): Promise<StoreSettingsDto> {
    await this.settings.updateFrom(body, this.registry);
    this.logger.log(`Settings changed: ${Object.keys(body).join(', ')}`);

    return this.get();
  }
}
