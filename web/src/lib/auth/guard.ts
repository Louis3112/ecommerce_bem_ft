import { redirect } from "@tanstack/react-router";
import { useSession } from "../session/store";
import { useMe } from "../api/hooks";

export function requireAuth(returnTo: string): void {
  if (!useSession.getState().refreshToken) {
    throw redirect({ to: "/login", search: { returnTo } });
  }
}

export function requireAdmin(returnTo: string): void {
  requireAuth(returnTo);
}

export function useCurrentUser() {
  const { refreshToken } = useSession();
  return useMe(!!refreshToken);
}

/** Both staff roles, because `super_admin` is a superset of `admin`. */
export function isAdminRole(role: string | undefined): boolean {
  return role === "admin" || role === "super_admin";
}

export function useIsAdmin(): boolean {
  const { data: user } = useCurrentUser();
  return isAdminRole(user?.role);
}

/** Only a super admin may reassign a role or delete an account. */
export function useIsSuperAdmin(): boolean {
  const { data: user } = useCurrentUser();
  return user?.role === "super_admin";
}
