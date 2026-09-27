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
 * example `["manual"]` or `["manual","qris"]`. Manual rides along only while
 * the manual_enabled flag is on, so turning it off hides transfer checkout.
 * The PATCH guardrail (at least one method must stay on) is what keeps a bad
 * write from stranding checkout with nothing, not force-inclusion here.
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
      return (await this.settings.manualEnabled())
        ? [toPaymentMethod(MANUAL_PROVIDER)]
        : [];
    }

    const methods = parseProviderList(stored);

    if (!(await this.settings.manualEnabled())) {
      return methods.filter((name) => name !== MANUAL_PROVIDER);
    }

    if (!methods.includes(toPaymentMethod(MANUAL_PROVIDER))) {
      methods.unshift(toPaymentMethod(MANUAL_PROVIDER));
    }
    return methods;
  }

  async setEnabled(names: string[]): Promise<PaymentMethod[]> {
    const serialized = serializeProviderList(names);

    await this.settings.setRaw(PAYMENT_PROVIDERS_SETTING, serialized);

    return parseProviderList(serialized);
  }
}
