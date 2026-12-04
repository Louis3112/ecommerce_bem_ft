import { apiBaseUrl } from "../api/fetch";
import { readPersistedRefresh, useSession } from "../session/store";

let inflight: Promise<string> | null = null;

/**
 * Google OAuth returns the user to the frontend origin with tokens in the URL
 * fragment (`#accessToken=...&refreshToken=...`). Reads and clears that fragment
 * (via `history.replaceState`, so the tokens never linger in the address bar or
 * history) and stashes them as the session. Returns true when a Google sign-in
 * was consumed, so the caller can skip the boot-time token refresh.
 */
export function consumeGoogleFragment(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const hash = window.location.hash;
  if (!hash || hash.length < 2) {
    return false;
  }

  const params = new URLSearchParams(hash.slice(1));
  const accessToken = params.get("accessToken");
  const refreshToken = params.get("refreshToken");
  if (!accessToken || !refreshToken) {
    return false;
  }

  useSession.getState().setTokens({ accessToken, refreshToken });
  window.history.replaceState(
    null,
    "",
    window.location.pathname + window.location.search,
  );
  return true;
}

/** Outcomes the refresh endpoint can produce; only `unauthorized` may clear the session. */
type RefreshOutcome =
  | { kind: "ok"; accessToken: string }
  | { kind: "unauthorized" }
  | { kind: "transient" };

export class RefreshError extends Error {
  readonly kind: "unauthorized" | "transient";

  constructor(kind: "unauthorized" | "transient") {
    super(`Refresh ${kind}`);
    this.kind = kind;
  }
}

async function doRefresh(token: string): Promise<string> {
  const outcome = await attemptRefresh(token);

  if (outcome.kind !== "ok") {
    throw new RefreshError(outcome.kind);
  }

  return outcome.accessToken;
}

async function attemptRefresh(token: string): Promise<RefreshOutcome> {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: token }),
    });
  } catch {
    // Offline, DNS, or a dead backend: nothing here invalidates the session.
    return { kind: "transient" };
  }

  if (response.status === 401) {
    return { kind: "unauthorized" };
  }

  if (!response.ok) {
    // 429/5xx: the token may still be perfectly good.
    return { kind: "transient" };
  }

  const body = (await response.json().catch(() => null)) as {
    data?: { tokens?: { accessToken: string; refreshToken: string } };
  } | null;
  const tokens = body?.data?.tokens;

  if (!tokens) {
    return { kind: "transient" };
  }

  useSession.getState().setTokens(tokens);
  return { kind: "ok", accessToken: tokens.accessToken };
}

function adoptPersistedToken(): void {
  const persisted = readPersistedRefresh();
  if (persisted && persisted !== useSession.getState().refreshToken) {
    useSession.setState({ refreshToken: persisted });
  }
}

export function refreshAccessToken(): Promise<string> {
  adoptPersistedToken();
  const current = useSession.getState().refreshToken;

  if (!current) {
    return Promise.reject(new Error("No refresh token"));
  }

  if (!inflight) {
    inflight = doRefresh(current)
      .catch((error: unknown) => {
        const latest = readPersistedRefresh();
        if (latest && latest !== current) {
          return doRefresh(latest);
        }
        throw error;
      })
      .finally(() => {
        inflight = null;
      });
  }

  return inflight;
}

export function clearSession(): void {
  useSession.getState().clear();
}

/**
 * Boot-time session restore. On a fresh load the access token is gone (only the
 * refresh token persists), so this swaps it for a fresh access token once, then
 * flips `restored`. Queries should hold off until `restored` is true so they
 * don't fire unauthenticated and read the user as logged out. Only an explicit
 * 401 clears the session — a transient failure keeps the token so the next
 * request can retry the refresh instead of dumping a still-valid login.
 */
export async function restoreSession(options?: {
  consumeGoogle?: boolean;
}): Promise<void> {
  if (options?.consumeGoogle !== false && consumeGoogleFragment()) {
    return;
  }

  const { accessToken, refreshToken } = useSession.getState();

  if (!refreshToken) {
    useSession.getState().markRestored();
    return;
  }

  if (accessToken) {
    useSession.getState().markRestored();
    return;
  }

  try {
    await refreshAccessToken();
  } catch (error) {
    if (error instanceof RefreshError && error.kind === "unauthorized") {
      clearSession();
    }
  } finally {
    useSession.getState().markRestored();
  }
}
