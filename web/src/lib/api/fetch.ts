import createClient, { type Middleware } from "openapi-fetch";
import {
  clearSession,
  refreshAccessToken,
  RefreshError,
} from "../auth/refresh";
import type { paths } from "./schema";
import { useSession } from "../session/store";
import { ApiError, type ApiErrorBody } from "./client";

const baseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export const apiBaseUrl = baseUrl;

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    const token = useSession.getState().accessToken;

    if (token) {
      request.headers.set("Authorization", `Bearer ${token}`);
    }

    return request;
  },
  async onResponse({ response }) {
    if (!response.ok) {
      const body = (await response
        .clone()
        .json()
        .catch(() => null)) as { error?: ApiErrorBody } | null;

      if (body?.error) {
        throw new ApiError(response.status, body.error);
      }
    }

    return response;
  },
};

export const api = createClient<paths>({ baseUrl, fetch: withRefresh });
api.use(authMiddleware);

async function withRefresh(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const response = await fetch(input, init);

  if (response.status !== 401) {
    return response;
  }

  if (new Headers(init?.headers).get("x-retried")) {
    return response;
  }

  try {
    const accessToken = await refreshAccessToken();
    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${accessToken}`);
    headers.set("x-retried", "1");
    return await fetch(input, { ...init, headers });
  } catch (error) {
    if (error instanceof RefreshError && error.kind === "unauthorized") {
      clearSession();
    }
    return response;
  }
}

export type ApiPaths = paths;
