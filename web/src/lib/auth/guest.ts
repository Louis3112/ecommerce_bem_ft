import { redirect } from "@tanstack/react-router";
import { useSession } from "../session/store";
import { RefreshError, restoreSession } from "./refresh";

export async function requireGuest(): Promise<void> {
  const session = useSession.getState();
  if (!session.accessToken && (!session.restored || session.refreshToken)) {
    await restoreSession({ consumeGoogle: false });
  }

  const { accessToken, refreshToken } = useSession.getState();
  if (accessToken) {
    throw redirect({ to: "/", replace: true });
  }
  if (refreshToken) {
    throw new RefreshError("transient");
  }
}

export function useShowGuestLinks(): boolean {
  return useSession(
    (state) => state.restored && !state.accessToken && !state.refreshToken,
  );
}
