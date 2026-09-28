import { create } from "zustand";

interface AuthTokens {
  accessToken: string | null;
  refreshToken: string | null;
}

interface SessionState extends AuthTokens {
  /** True once a boot-time access-token restore has settled (success or fail). */
  restored: boolean;
  setTokens: (tokens: AuthTokens) => void;
  clear: () => void;
  markRestored: () => void;
}

const REFRESH_KEY = "ft-unesa.refreshToken";

function readPersistedRefresh(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export { readPersistedRefresh };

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
  restored: false,
  setTokens: (tokens) => {
    persistRefresh(tokens.refreshToken);
    set({ ...tokens, restored: true });
  },
  clear: () => {
    persistRefresh(null);
    set({ accessToken: null, refreshToken: null, restored: true });
  },
  markRestored: () => set({ restored: true }),
}));

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== REFRESH_KEY) {
      return;
    }
    if (event.newValue) {
      useSession.setState({ refreshToken: event.newValue });
    } else {
      useSession.getState().clear();
    }
  });
}
