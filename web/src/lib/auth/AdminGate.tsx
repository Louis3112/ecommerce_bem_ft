import type { ReactNode } from "react";
import { useSession } from "../session/store";
import { useMe } from "../api/hooks";
import { isAdminRole } from "./guard";

/** Role gate: requireAdmin (beforeLoad) checks auth; this checks the async role. */
export function AdminGate({ children }: { children: ReactNode }) {
  const { accessToken, refreshToken, restored } = useSession();
  const { data: user, isLoading } = useMe(!!refreshToken);

  if ((!!refreshToken && !restored) || isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-pulse bg-muted" />
      </div>
    );
  }

  if (!refreshToken || !accessToken || !isAdminRole(user?.role)) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="font-display text-2xl tracking-wide uppercase">
          Area khusus pengelola
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Kamu perlu masuk dengan akun pengelola untuk membuka halaman ini.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
