import { Injectable } from '@nestjs/common';
import { SettingsService } from '@/platform/settings/settings.service.js';
import {
  MANUAL_PROVIDER,
  parseProviderList,
  serializeProviderList,
  toPaymentMethod,
  type PaymentMethod,
} from './payment-providers.js';

/**
 * The settings key holding the enabled list. A JSON array of names, for
 * example `["manual"]` or `["manual","xendit"]`. Manual is force-included on
 * read when missing, so a bad write can never strand checkout with nothing.
 */
export const PAYMENT_PROVIDERS_SETTING = 'payment_providers';

/**
 * Name-to-implementation mapping, once gateways land. Today the map holds one
 * entry (manual, which needs no class); a gateway PR registers its provider
 * here without touching checkout, the settings screen, or the sweep.
 */
@Injectable()
export class PaymentRegistry {
  constructor(private readonly settings: SettingsService) {}

  async enabled(): Promise<PaymentMethod[]> {
    const stored = await this.settings.getRaw(PAYMENT_PROVIDERS_SETTING);

    if (stored === undefined) {
      return [toPaymentMethod(MANUAL_PROVIDER)];
    }

    return parseProviderList(stored);
  }

  async setEnabled(names: string[]): Promise<PaymentMethod[]> {
    const serialized = serializeProviderList(names);

    await this.settings.setRaw(PAYMENT_PROVIDERS_SETTING, serialized);

    return parseProviderList(serialized);
  }
}
