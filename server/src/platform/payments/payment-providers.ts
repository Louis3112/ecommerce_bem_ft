/**
 * What a payment provider is, as far as this codebase is concerned. The
 * manual flow is provider zero: transfer plus receipt photo, no API, no
 * webhook, always available. A gateway is anything else, and gateways arrive
 * as settings rows plus a class, never as a migration: the order column is a
 * plain varchar precisely so `xendit` or `midtrans` need no schema change.
 */

import { normalizePakasirMethod } from './pakasir/pakasir.client.js';

/** Always present. The transfer-plus-receipt flow, no API involved. */
export const MANUAL_PROVIDER = 'manual' as const;

export type PaymentProviderName = typeof MANUAL_PROVIDER | (string & {});

/**
 * Branded, never a bare string: a provider name must come from the enabled
 * list or the `manual` constant, so passing an order number or a reference
 * where a method belongs is a compile error, not a runtime mystery.
 */
export type PaymentMethod = string & { readonly __brand: 'PaymentMethod' };

export function toPaymentMethod(name: string): PaymentMethod {
  return name as PaymentMethod;
}

export interface PaymentProviderInfo {
  name: PaymentMethod;
  manual: boolean;
}

export function manualProvider(): PaymentProviderInfo {
  return { name: toPaymentMethod(MANUAL_PROVIDER), manual: true };
}

export function parseProviderList(raw: string): PaymentMethod[] {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  const names = parsed
    .filter(
      (entry): entry is string =>
        typeof entry === 'string' && entry.trim() !== '',
    )
    .map((entry) => {
      const name = entry.trim().toLowerCase();
      if (name === MANUAL_PROVIDER) {
        return toPaymentMethod(MANUAL_PROVIDER);
      }
      if (name.startsWith('pakasir:')) {
        const normalized = normalizePakasirMethod(
          name.slice('pakasir:'.length),
        );
        return normalized ? toPaymentMethod(`pakasir:${normalized}`) : null;
      }
      return toPaymentMethod(name);
    })
    .filter((entry): entry is PaymentMethod => entry !== null);

  return [...new Set(names)];
}

export function serializeProviderList(names: string[]): string {
  const cleaned = names
    .map((name) => toPaymentMethod(name.trim().toLowerCase()))
    .filter((name) => name !== '');

  return JSON.stringify([...new Set(cleaned)]);
}
