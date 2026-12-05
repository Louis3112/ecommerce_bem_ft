import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { inArray, sql } from 'drizzle-orm';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { ApiException } from '@/shared/http/exception.js';
import {
  CHECKOUT_ENABLED_KEY,
  DELIVERY_ENABLED_KEY,
  MANUAL_ACCOUNT_NAME_KEY,
  MANUAL_ACCOUNT_NUMBER_KEY,
  MANUAL_BANK_NAME_KEY,
  MANUAL_ENABLED_KEY,
  MANUAL_QRIS_STORAGE_KEY,
  MANUAL_QRIS_URL_KEY,
  PICKUP_HOURS_KEY,
  PICKUP_LOCATION_KEY,
  REQUIRE_EMAIL_VERIFICATION_KEY,
  SETTING_DEFS,
  isSettingKey,
  parseCheckoutEnabled,
  parseSettingValue,
  settings,
  type SettingKey,
} from '@/platform/database/schema/settings.js';

/**
 * Dumb key-value storage for the knobs the admin can turn at runtime. The
 * database wins when a row exists; env stays the fallback, so a fresh clone
 * without any rows behaves exactly like before. Out of range values are
 * impossible: the check constraints reject them on write, and this service
 * clamps defensively on read in case a row predates the constraint.
 */
@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly config: ConfigService,
  ) {}

  async unpaidOrderTtlHours(): Promise<number> {
    return (await this.all()).unpaid_order_ttl_hours;
  }

  async passwordResetTtlMinutes(): Promise<number> {
    return (await this.all()).password_reset_ttl_minutes;
  }

  async checkoutEnabled(): Promise<boolean> {
    return parseCheckoutEnabled(await this.getRaw(CHECKOUT_ENABLED_KEY));
  }

  async setCheckoutEnabled(enabled: boolean): Promise<boolean> {
    await this.setRaw(CHECKOUT_ENABLED_KEY, String(enabled));

    return enabled;
  }

  async deliveryEnabled(): Promise<boolean> {
    return parseCheckoutEnabled(await this.getRaw(DELIVERY_ENABLED_KEY));
  }

  async setDeliveryEnabled(enabled: boolean): Promise<boolean> {
    await this.setRaw(DELIVERY_ENABLED_KEY, String(enabled));

    return enabled;
  }

  async requireEmailVerification(): Promise<boolean> {
    return parseCheckoutEnabled(
      await this.getRaw(REQUIRE_EMAIL_VERIFICATION_KEY),
    );
  }

  async setRequireEmailVerification(required: boolean): Promise<boolean> {
    await this.setRaw(REQUIRE_EMAIL_VERIFICATION_KEY, String(required));

    return required;
  }

  async manualEnabled(): Promise<boolean> {
    return parseCheckoutEnabled(await this.getRaw(MANUAL_ENABLED_KEY));
  }

  async setManualEnabled(enabled: boolean): Promise<boolean> {
    await this.setRaw(MANUAL_ENABLED_KEY, String(enabled));

    return enabled;
  }

  async manualBank(): Promise<{
    bankName: string;
    accountNumber: string;
    accountName: string;
  } | null> {
    const bankName =
      (await this.getRaw(MANUAL_BANK_NAME_KEY)) ??
      this.config.get<string>('PAYMENT_BANK_NAME');
    const accountNumber =
      (await this.getRaw(MANUAL_ACCOUNT_NUMBER_KEY)) ??
      this.config.get<string>('PAYMENT_ACCOUNT_NUMBER');
    const accountName =
      (await this.getRaw(MANUAL_ACCOUNT_NAME_KEY)) ??
      this.config.get<string>('PAYMENT_ACCOUNT_NAME');

    if (!bankName || !accountNumber || !accountName) {
      return null;
    }

    return { bankName, accountNumber, accountName };
  }

  /** Static QRIS image uploaded by an admin for manual payment instructions. */
  async manualQris(): Promise<{ url: string; storageKey: string } | null> {
    const url = (await this.getRaw(MANUAL_QRIS_URL_KEY))?.trim();
    const storageKey = (await this.getRaw(MANUAL_QRIS_STORAGE_KEY))?.trim();

    if (!url) {
      return null;
    }

    return { url, storageKey: storageKey ?? '' };
  }

  async setManualQris(url: string, storageKey: string): Promise<void> {
    await this.setRaw(MANUAL_QRIS_URL_KEY, url);
    await this.setRaw(MANUAL_QRIS_STORAGE_KEY, storageKey);
  }

  async clearManualQris(): Promise<string | null> {
    const previous = (await this.getRaw(MANUAL_QRIS_STORAGE_KEY))?.trim();
    await this.setRaw(MANUAL_QRIS_URL_KEY, '');
    await this.setRaw(MANUAL_QRIS_STORAGE_KEY, '');

    return previous || null;
  }

  /** Where and when buyers collect pickup orders; empty means unset. */
  async pickupInfo(): Promise<{
    location: string | null;
    hours: string | null;
  }> {
    const location = await this.getRaw(PICKUP_LOCATION_KEY);
    const hours = await this.getRaw(PICKUP_HOURS_KEY);

    // Rows written before the trim on write could still carry padding.
    return {
      location: location?.trim() || null,
      hours: hours?.trim() || null,
    };
  }

  async getRaw(key: string): Promise<string | undefined> {
    const rows = await this.db
      .select({ value: settings.value })
      .from(settings)
      .where(sql`${settings.key} = ${key}`)
      .limit(1);

    return rows[0]?.value;
  }

  async setRaw(key: string, value: string): Promise<void> {
    await this.db
      .insert(settings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value, updatedAt: new Date() },
      });
  }

  async all(): Promise<Record<SettingKey, number>> {
    const rows = await this.db
      .select({ key: settings.key, value: settings.value })
      .from(settings)
      .where(inArray(settings.key, Object.keys(SETTING_DEFS)));

    const values = {
      unpaid_order_ttl_hours: this.config.getOrThrow<number>(
        SETTING_DEFS.unpaid_order_ttl_hours.env,
      ),
      password_reset_ttl_minutes: this.config.getOrThrow<number>(
        SETTING_DEFS.password_reset_ttl_minutes.env,
      ),
    } satisfies Record<SettingKey, number>;

    for (const row of rows) {
      if (!isSettingKey(row.key)) {
        this.logger.warn(`Ignoring unknown setting "${row.key}"`);
        continue;
      }

      const parsed = parseSettingValue(row.key, row.value);
      const { min, max } = SETTING_DEFS[row.key];

      if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
        this.logger.warn(
          `Ignoring out of range setting "${row.key}"=${row.value}`,
        );
        continue;
      }

      values[row.key] = parsed;
    }

    return values;
  }

  async set(key: SettingKey, value: number): Promise<number> {
    const [saved] = await this.db
      .insert(settings)
      .values({ key, value: String(value), updatedAt: new Date() })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: String(value), updatedAt: new Date() },
      })
      .returning({ value: settings.value });

    return parseSettingValue(key, saved?.value ?? String(value));
  }

  async updateFrom(
    body: {
      unpaidOrderTtlHours?: number;
      passwordResetTtlMinutes?: number;
      paymentProviders?: string[];
      checkoutEnabled?: boolean;
      deliveryEnabled?: boolean;
      requireEmailVerification?: boolean;
      manualEnabled?: boolean;
      manualBankName?: string;
      manualAccountNumber?: string;
      manualAccountName?: string;
      pickupLocation?: string;
      pickupHours?: string;
    },
    // Structural, not PaymentRegistry: importing it would point the edge
    // settings→payments, recreating the cycle the registry was split to avoid.
    registry: {
      setEnabled(names: string[]): Promise<unknown>;
      enabled(): Promise<string[]>;
    },
  ): Promise<void> {
    if (body.unpaidOrderTtlHours !== undefined) {
      await this.set('unpaid_order_ttl_hours', body.unpaidOrderTtlHours);
    }

    if (body.passwordResetTtlMinutes !== undefined) {
      await this.set(
        'password_reset_ttl_minutes',
        body.passwordResetTtlMinutes,
      );
    }

    if (body.deliveryEnabled !== undefined) {
      await this.setDeliveryEnabled(body.deliveryEnabled);
    }

    if (body.requireEmailVerification !== undefined) {
      await this.setRequireEmailVerification(body.requireEmailVerification);
    }

    const manual =
      body.manualEnabled !== undefined
        ? body.manualEnabled
        : await this.manualEnabled();
    const listed = (body.paymentProviders ?? (await registry.enabled())).map(
      (name) => name.trim().toLowerCase(),
    );
    const effective = new Set(
      listed.filter((name) => name !== '' && name !== 'manual'),
    );
    if (manual) {
      effective.add('manual');
    }
    if (effective.size === 0) {
      throw ApiException.badRequest('Keep at least one payment method enabled');
    }

    if (body.manualEnabled !== undefined) {
      await this.setManualEnabled(body.manualEnabled);
    }

    if (body.manualBankName !== undefined) {
      await this.setRaw(MANUAL_BANK_NAME_KEY, body.manualBankName);
    }

    if (body.manualAccountNumber !== undefined) {
      await this.setRaw(MANUAL_ACCOUNT_NUMBER_KEY, body.manualAccountNumber);
    }

    if (body.manualAccountName !== undefined) {
      await this.setRaw(MANUAL_ACCOUNT_NAME_KEY, body.manualAccountName);
    }

    if (body.pickupLocation !== undefined) {
      await this.setRaw(PICKUP_LOCATION_KEY, body.pickupLocation.trim());
    }

    if (body.pickupHours !== undefined) {
      await this.setRaw(PICKUP_HOURS_KEY, body.pickupHours.trim());
    }

    if (body.paymentProviders !== undefined) {
      await registry.setEnabled(body.paymentProviders);
    }

    if (body.checkoutEnabled !== undefined) {
      await this.setCheckoutEnabled(body.checkoutEnabled);
    }
  }

  async pruneUnknown(knownExtra: string[] = []): Promise<number> {
    const known = [...Object.keys(SETTING_DEFS), ...knownExtra];
    const deleted = await this.db
      .delete(settings)
      .where(sql`${settings.key} not in (${sql.join(known, sql`, `)})`)
      .returning({ key: settings.key });

    return deleted.length;
  }
}
