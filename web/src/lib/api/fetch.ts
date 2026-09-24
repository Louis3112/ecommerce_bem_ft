import createClient, { type Middleware } from "openapi-fetch";
import { clearSession, refreshAccessToken } from "../auth/refresh";
import type { paths } from "./schema";
import { useSession } from "../session/store";
import { ApiError, type ApiErrorBody } from "./client";

const baseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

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

  if (
    response.status !== 401 ||
    (init?.headers as Record<string, string> | undefined)?.["x-retried"]
  ) {
    return response;
  }

  try {
    const accessToken = await refreshAccessToken();
    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${accessToken}`);
    headers.set("x-retried", "1");
    return await fetch(input, { ...init, headers });
  } catch {
    clearSession();
    return response;
  }
}

export type ApiPaths = paths;
