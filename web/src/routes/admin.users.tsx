import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { QueryState } from "../components/ui/QueryState";
import { useAdminUsers } from "../lib/api/hooks";
import { useIsAdmin } from "../lib/auth/guard";
import { cn } from "../lib/utils";
import { UserRow } from "../components/admin/users/user-row";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsers,
});

function AdminUsers() {
  const isAdmin = useIsAdmin();
  const { data, isLoading, isError, error, refetch } = useAdminUsers(isAdmin);
  const [query, setQuery] = useState("");
  const [verifiedFilter, setVerifiedFilter] = useState<
    "all" | "verified" | "unverified"
  >("all");

  const users = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      if (verifiedFilter === "verified" && user.emailVerified !== true) {
        return false;
      }
      if (verifiedFilter === "unverified" && user.emailVerified === true) {
        return false;
      }
      if (q.length === 0) {
        return true;
      }
      return (
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q)
      );
    });
  }, [users, query, verifiedFilter]);

  const searching = query.trim().length > 0 || verifiedFilter !== "all";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-wide uppercase">
            Pengguna
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {users.length} akun terdaftar, atur peran dan status akun di sini
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full sm:w-72">
            <label
              htmlFor="cari-pengguna"
              className="mb-1.5 block text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase"
            >
              Cari pengguna
            </label>
            <input
              id="cari-pengguna"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama atau email…"
              autoComplete="off"
              className="w-full rounded-none border border-input bg-card px-4 py-2.5 text-sm text-card-foreground outline-none placeholder:text-placeholder focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>
          <div>
            <span
              id="filter-verifikasi-label"
              className="mb-1.5 block text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase"
            >
              Verifikasi
            </span>
            <div
              role="group"
              aria-labelledby="filter-verifikasi-label"
              className="flex gap-2"
            >
              {(
                [
                  { value: "all", label: "Semua" },
                  { value: "verified", label: "Terverifikasi" },
                  { value: "unverified", label: "Belum" },
                ] as const
              ).map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setVerifiedFilter(value)}
                  aria-pressed={verifiedFilter === value}
                  className={cn(
                    "border px-3 py-2.5 text-[11px] font-bold tracking-widest uppercase transition-colors",
                    verifiedFilter === value
                      ? "border-volt bg-volt text-volt-foreground"
                      : "border-border text-muted-foreground hover:border-volt hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={filtered.length === 0}
        onRetry={() => void refetch()}
        emptyMessage={
          searching
            ? "Tidak ada pengguna yang cocok dengan pencarian"
            : "Belum ada pengguna"
        }
        skeleton="table"
      >
        <div className="mt-6 overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead>
              <tr className="text-[11px] font-bold tracking-[0.15em] text-muted-foreground uppercase">
                <th scope="col" className="px-4 py-3">
                  Nama
                </th>
                <th scope="col" className="px-4 py-3">
                  Email
                </th>
                <th scope="col" className="px-4 py-3">
                  Peran
                </th>
                <th scope="col" className="px-4 py-3">
                  Verifikasi
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Terdaftar
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <UserRow key={user.id} user={user} />
              ))}
            </tbody>
          </table>
        </div>
      </QueryState>
    </div>
  );
}
