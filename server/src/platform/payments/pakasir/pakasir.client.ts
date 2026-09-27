/**
 * Thin HTTP client for Pakasir API v2.
 *
 * Reference: https://pakasir.com/p/create-transaction (create endpoint,
 * find-or-create semantics, 2 req/s limit, method list and min/max amounts)
 * Reference: https://pakasir.com/p/transaction-status (status endpoint,
 * 1 req per 4s per txn, pending/completed/canceled states)
 * Reference: https://pakasir.com/p/cancel-transaction (cancel endpoint,
 * 2 req/s limit, `{message}` response)
 * Reference: https://pakasir.com/p/webhook (webhook body shape, X-Secret
 * verification, must answer 200, success-only delivery)
 * Reference: https://pakasir.com/p/fee-calculator (public per-amount fee
 * table, no key required)
 *
 * v1 (https://pakasir.com/p/docs) is deprecated and dies 20 Oct 2026;
 * this client targets v2 only.
 */

export const PAKASIR_API_BASE = 'https://app.pakasir.com';

/** Reference: https://pakasir.com/p/create-transaction, Metode pembayaran. */
export const PAKASIR_METHODS = ['payment_link'] as const;

export type PakasirMethod = (typeof PAKASIR_METHODS)[number];

/**
 * Retired per-method codes. Checkout used to offer QRIS and VA inline;
 * everything now goes through the hosted link. Still recognized so stored
 * configs and in-flight checkouts normalize instead of breaking.
 */
const LEGACY_PAKASIR_METHODS = [
  'qris',
  'bri_va',
  'bni_va',
  'cimb_niaga_va',
  'permata_va',
  'maybank_va',
  'bnc_va',
  'artha_graha_va',
  'sampoerna_va',
] as const;

export function isPakasirMethod(value: string): value is PakasirMethod {
  return (PAKASIR_METHODS as readonly string[]).includes(value);
}

export function normalizePakasirMethod(value: string): PakasirMethod | null {
  if (isPakasirMethod(value)) {
    return value;
  }
  if ((LEGACY_PAKASIR_METHODS as readonly string[]).includes(value)) {
    return 'payment_link';
  }
  return null;
}

/** Reference: https://pakasir.com/p/create-transaction, Response. */
export interface PakasirTransaction {
  txn_id: string;
  payment_link?: string;
  project?: string;
  order_id?: string;
  amount?: number;
  fee?: number;
  total_payment?: number;
  payment_method?: string;
  qr_string?: string;
  va_number?: string;
  expired_at?: string;
  is_sandbox?: boolean;
  status?: string;
  completed_at?: string | null;
}

/** Reference: https://pakasir.com/p/transaction-status, Response. */
export interface PakasirStatus {
  txn_id: string;
  order_id: string;
  amount: number;
  is_sandbox: boolean;
  status: 'pending' | 'completed' | 'canceled';
  completed_at: string | null;
}

/**
 * Reference: https://pakasir.com/p/webhook, Request. Only `completed`
 * is ever delivered; anything else is ignored, never trusted.
 */
export interface PakasirWebhook {
  txn_id: string;
  order_id: string;
  amount: number;
  is_sandbox: boolean;
  status: string;
  completed_at: string | null;
}

export interface PakasirConfig {
  slug: string;
  apiKey: string;
  webhookSecret: string;
}

async function request<T>(
  config: PakasirConfig,
  path: string,
  init?: RequestInit,
): Promise<T> {
  // Reference: https://pakasir.com/p/create-transaction, Request.
  // Auth travels as X-Api-Key header in v2, not a body field as in v1.
  const extraHeaders: Record<string, string> =
    init?.headers !== undefined && typeof init.headers === 'object'
      ? (init.headers as Record<string, string>)
      : {};
  const response = await fetchFn()(`${PAKASIR_API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': config.apiKey,
      ...extraHeaders,
    },
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');

    throw new Error(
      `Pakasir ${path} answered ${response.status}${text ? `: ${text.slice(0, 200)}` : ''}`,
    );
  }

  return response.json() as Promise<T>;
}

type FetchFn = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

let fetchOverride: FetchFn | null = null;

export function setFetchForTests(fn: FetchFn | null): void {
  fetchOverride = fn;
}

function fetchFn(): FetchFn {
  return fetchOverride ?? fetch;
}

export async function createTransaction(
  config: PakasirConfig,
  orderId: string,
  method: PakasirMethod,
  amount: number,
): Promise<PakasirTransaction> {
  // Reference: https://pakasir.com/p/create-transaction, Endpoint.
  // POST /api/v2/create-transaction/{slug}/{order_id}, body {method, amount}.
  return request<PakasirTransaction>(
    config,
    `/api/v2/create-transaction/${config.slug}/${orderId}`,
    { method: 'POST', body: JSON.stringify({ method, amount }) },
  );
}

export async function transactionStatus(
  config: PakasirConfig,
  txnId: string,
): Promise<PakasirStatus> {
  // Reference: https://pakasir.com/p/transaction-status, Endpoint.
  // GET /api/v2/transaction-status/{slug}/{txn_id}.
  return request<PakasirStatus>(
    config,
    `/api/v2/transaction-status/${config.slug}/${txnId}`,
  );
}

/**
 * Reference: https://pakasir.com/p/fee-calculator, Endpoint.
 * GET /api/v2/payment-fee/{amount}. Public, no key. Keys are method codes,
 * values are rupiah fees for that amount.
 */
export async function paymentFee(
  amount: number,
): Promise<Record<string, number>> {
  const response = await fetchFn()(
    `${PAKASIR_API_BASE}/api/v2/payment-fee/${amount}`,
  );

  if (!response.ok) {
    throw new Error(`Pakasir fee table answered ${response.status}`);
  }

  return response.json() as Promise<Record<string, number>>;
}

export async function cancelTransaction(
  config: PakasirConfig,
  txnId: string,
): Promise<void> {
  // Reference: https://pakasir.com/p/cancel-transaction, Endpoint.
  // POST /api/v2/cancel-transaction/{slug}/{txn_id}, body empty.
  await request<{ message: string }>(
    config,
    `/api/v2/cancel-transaction/${config.slug}/${txnId}`,
    { method: 'POST' },
  );
}
