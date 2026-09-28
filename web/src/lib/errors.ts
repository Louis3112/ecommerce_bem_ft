import { ApiError } from "./api/client";

/**
 * Customer-facing copy for a failed request. Deliberately never mentions
 * "server", "backend", "network", or status codes — the shopper only needs to
 * know it didn't work and they can try again. Field/validation messages from
 * the API are shown verbatim since those are already human-readable.
 *
 * Backend status codes are shared across unrelated cases (login failures are
 * all one 401), so call sites pass `overrides` when the context pins the
 * meaning down — e.g. a 401 on the login form is always wrong credentials.
 */
export function friendlyError(
  error: unknown,
  overrides?: Partial<Record<number, string>>,
): string {
  if (error instanceof ApiError) {
    const override = overrides?.[error.status];
    if (override) {
      return override;
    }
    if (error.status >= 500 || error.status === 0) {
      return "Koneksi lagi bermasalah. Coba beberapa saat lagi ya.";
    }
    if (error.status === 429) {
      return "Terlalu sering mencoba. Tunggu sebentar ya.";
    }
    if (error.status === 404) {
      return "Yang kamu cari tidak ketemu.";
    }
    if (error.status === 409) {
      return "Data ini sepertinya sudah ada. Coba yang lain ya.";
    }
    if (error.status === 401 || error.status === 403) {
      return "Kamu perlu masuk dulu untuk lanjut.";
    }
    if (
      error.message &&
      error.message.length > 0 &&
      error.message.length < 120
    ) {
      return error.message;
    }
    return "Ada yang tidak beres. Coba lagi ya.";
  }

  if (error instanceof TypeError) {
    return "Koneksi lagi bermasalah. Coba beberapa saat lagi ya.";
  }

  return "Ada yang tidak beres. Coba lagi ya.";
}
