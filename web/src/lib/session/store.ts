import { create } from "zustand";

interface AuthTokens {
  accessToken: string | null;
  refreshToken: string | null;
}

interface SessionState extends AuthTokens {
  setTokens: (tokens: AuthTokens) => void;
  clear: () => void;
}

const REFRESH_KEY = "ft-unesa.refreshToken";

function readPersistedRefresh(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

function persistRefresh(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(REFRESH_KEY, token);
    } else {
      localStorage.removeItem(REFRESH_KEY);
    }
  } catch {
    // Private mode or blocked storage: session simply won't survive reloads.
  }
}

export const useSession = create<SessionState>()((set) => ({
  accessToken: null,
  refreshToken: readPersistedRefresh(),
  setTokens: (tokens) => {
    persistRefresh(tokens.refreshToken);
    set(tokens);
  },
  clear: () => {
    persistRefresh(null);
    set({ accessToken: null, refreshToken: null });
  },
}));
