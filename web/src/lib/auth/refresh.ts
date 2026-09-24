import { api } from "../api/fetch";
import { useSession } from "../session/store";

let inflight: Promise<string> | null = null;

async function doRefresh(token: string): Promise<string> {
  const { data, error } = await api.POST("/auth/refresh", {
    body: { refreshToken: token },
  });

  if (error || !data?.data) {
    throw new Error("Refresh failed");
  }

  useSession.getState().setTokens(data.data.tokens);
  return data.data.tokens.accessToken;
}

export function refreshAccessToken(): Promise<string> {
  const current = useSession.getState().refreshToken;

  if (!current) {
    return Promise.reject(new Error("No refresh token"));
  }

  if (!inflight) {
    inflight = doRefresh(current).finally(() => {
      inflight = null;
    });
  }

  return inflight;
}

export function clearSession(): void {
  useSession.getState().clear();
}
