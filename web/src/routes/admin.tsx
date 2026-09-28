import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ClipboardList, Package, Settings, Users } from "lucide-react";
import { requireAdmin } from "../lib/auth/guard";
import { AdminGate } from "../lib/auth/AdminGate";

export const Route = createFileRoute("/admin")({
  beforeLoad: () => requireAdmin("/admin"),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin/orders", label: "Pesanan", icon: ClipboardList },
  { to: "/admin/products", label: "Produk", icon: Package },
  { to: "/admin/users", label: "Pengguna", icon: Users },
  { to: "/admin/settings", label: "Pengaturan", icon: Settings },
] as const;

function AdminLayout() {
  return (
    <AdminGate>
      <div className="mx-auto min-h-[calc(100svh-3.75rem)] w-full max-w-7xl px-4 pt-12 sm:px-6 md:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
              Pengelola
            </p>
            <h1 className="mt-1 font-display text-3xl tracking-wide uppercase sm:text-4xl">
              Dasbor Toko
            </h1>
          </div>
        </div>

        <nav className="mt-8 flex flex-wrap gap-2 border-b border-border pb-px">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-2 border border-b-0 border-border px-4 py-2.5 text-xs font-bold tracking-widest text-muted-foreground uppercase transition-colors hover:text-foreground [&.active]:bg-volt [&.active]:text-volt-foreground"
            >
              <Icon className="size-4" strokeWidth={2.5} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="pt-8">
          <Outlet />
        </div>
      </div>
    </AdminGate>
  );
}
