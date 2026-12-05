import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, LogOut, Package, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLogout, useMe } from "../../lib/api/hooks";
import { isAdminRole } from "../../lib/auth/guard";
import { useSession } from "../../lib/session/store";

export function UserMenu() {
  const navigate = useNavigate();
  const { refreshToken, clear } = useSession();
  const { data: user } = useMe(!!refreshToken);
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user || !("name" in user)) return null;

  const onLogout = () => {
    setOpen(false);
    if (refreshToken) {
      logout.mutate({ refreshToken });
    }
    clear();
    void navigate({ to: "/" });
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 border border-border px-3 py-1.5 text-sm text-foreground transition-colors hover:border-volt hover:text-volt"
      >
        <UserRound className="size-4" strokeWidth={2.5} />
        <span className="hidden max-w-28 truncate sm:inline">
          {String(user.name)}
        </span>
        <ChevronDown
          className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          strokeWidth={2.5}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-52 border border-border bg-card shadow-lg"
        >
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-bold text-foreground">
              {String(user.name)}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {"email" in user ? String(user.email) : ""}
            </p>
          </div>
          {isAdminRole(user.role) && (
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-muted hover:text-volt"
            >
              <Package className="size-4" strokeWidth={2.5} />
              Dasbor pengelola
            </Link>
          )}
          <Link
            to="/orders"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-muted hover:text-volt"
          >
            <Package className="size-4" strokeWidth={2.5} />
            Pesanan saya
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2.5 border-t border-border px-4 py-2.5 text-left text-sm text-danger transition-colors hover:bg-muted"
          >
            <LogOut className="size-4" strokeWidth={2.5} />
            Keluar
          </button>
        </div>
      )}
    </div>
  );
}
