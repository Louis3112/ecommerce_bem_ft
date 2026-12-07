import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { confirmAction } from "../../../components/ui/confirm";
import { useToasts } from "../../../components/ui/Toasts";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  useDeleteUser,
  useDisableUser,
  useEnableUser,
  useResendVerification,
  useUpdateUserRole,
} from "../../../lib/api/hooks";
import { ApiError } from "../../../lib/api/client";
import type { components } from "../../../lib/api/schema";
import { friendlyError } from "../../../lib/errors";
import { useIsSuperAdmin } from "../../../lib/auth/guard";
import { cn } from "../../../lib/utils";

type ManagedUser = components["schemas"]["ManagedUserDto"];

const ROLE_LABEL: Record<ManagedUser["role"], string> = {
  admin: "Admin",
  customer: "Pelanggan",
  super_admin: "Super Admin",
};

/** Super-admin accounts only change by hand in the database (D2). */
const PROTECTED_HINT = "Akun Super Admin cuma bisa diubah langsung di database";

const SUPER_ADMIN_ONLY_HINT = "Khusus Super Admin";

function formatTanggal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

const ACCOUNT_GONE = "Akun ini sudah tidak ada, coba muat ulang daftarnya";

function roleError(error: unknown): string {
  if (
    error instanceof ApiError &&
    error.status === 400 &&
    error.message.includes("You cannot change your own role")
  ) {
    return friendlyError(error, {
      400: "Tidak bisa ubah peran sendiri, minta bantuan admin lain ya",
    });
  }
  return friendlyError(error, {
    400: "Gagal mengubah peran, coba cek lagi ya",
    404: ACCOUNT_GONE,
  });
}

function disableError(error: unknown): string {
  if (
    error instanceof ApiError &&
    error.status === 400 &&
    error.message.includes("You cannot disable your own account")
  ) {
    return friendlyError(error, {
      400: "Tidak bisa menonaktifkan akun sendiri, minta bantuan admin lain ya",
    });
  }
  return friendlyError(error, {
    400: "Akun gagal dinonaktifkan, coba cek lagi ya",
    404: ACCOUNT_GONE,
  });
}

function enableError(error: unknown): string {
  if (
    error instanceof ApiError &&
    error.status === 400 &&
    error.message.includes("Your account is not disabled")
  ) {
    return friendlyError(error, { 400: "Akun ini sudah aktif" });
  }
  return friendlyError(error, {
    400: "Akun gagal diaktifkan, coba cek lagi ya",
    404: ACCOUNT_GONE,
  });
}

function deleteUserError(error: unknown): string {
  if (
    error instanceof ApiError &&
    error.status === 400 &&
    error.message.includes("You cannot delete your own account")
  ) {
    return friendlyError(error, {
      400: "Tidak bisa hapus akun sendiri, minta bantuan admin lain ya",
    });
  }
  return friendlyError(error, {
    400: "Akun gagal dihapus, coba cek lagi ya",
    404: ACCOUNT_GONE,
  });
}

export function UserRow({ user }: { user: ManagedUser }) {
  const { push } = useToasts();
  const viewerIsSuperAdmin = useIsSuperAdmin();
  const updateRole = useUpdateUserRole(user.id);
  const disableUser = useDisableUser(user.id);
  const enableUser = useEnableUser(user.id);
  const deleteUser = useDeleteUser(user.id);
  const resend = useResendVerification();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const openMenu = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setMenuPos({ top: rect.bottom + 4, left: rect.right - 192 });
    }
    setMenuOpen((v) => !v);
  };

  const busy =
    updateRole.isPending ||
    disableUser.isPending ||
    enableUser.isPending ||
    deleteUser.isPending ||
    resend.isPending;
  const isActive = user.disabledAt === null;
  const isAdmin = user.role === "admin";
  const isProtectedTarget = user.role === "super_admin";
  const isStaff = isAdmin || isProtectedTarget;
  const verified = user.emailVerified === true;
  const roleActionLabel = isProtectedTarget
    ? "Peran terkunci"
    : isAdmin
      ? "Jadikan Pelanggan"
      : "Jadikan Admin";
  /** Why role-change and delete are unavailable, or undefined when they are. */
  const lockedHint = isProtectedTarget
    ? PROTECTED_HINT
    : viewerIsSuperAdmin
      ? undefined
      : SUPER_ADMIN_ONLY_HINT;

  const handleDelete = async () => {
    const ok = await confirmAction({
      title: `Hapus akun ${user.name}?`,
      message:
        "Sesi dan keranjangnya ikut terhapus permanen, sementara riwayat pesanannya tetap aman",
      confirmLabel: "Ya, hapus akun",
    });
    if (!ok) {
      return;
    }
    deleteUser.mutate(undefined, {
      onSuccess: () =>
        push({ kind: "success", message: `Akun ${user.name} dihapus` }),
      onError: (err) => push({ kind: "error", message: deleteUserError(err) }),
    });
  };

  const handleToggleRole = async () => {
    const nextRole = isAdmin ? "customer" : "admin";
    if (isAdmin) {
      const ok = await confirmAction({
        title: `Turunkan peran ${user.name}?`,
        message:
          "Akun ini akan menjadi pelanggan dan tidak bisa lagi membuka halaman pengelola",
        confirmLabel: "Ya, jadikan pelanggan",
      });
      if (!ok) {
        return;
      }
    }
    updateRole.mutate(
      { role: nextRole },
      {
        onSuccess: () =>
          push({
            kind: "success",
            message: `Peran ${user.name} diubah jadi ${ROLE_LABEL[nextRole]}`,
          }),
        onError: (err) => push({ kind: "error", message: roleError(err) }),
      },
    );
  };

  const handleToggleActive = async () => {
    if (isActive) {
      const ok = await confirmAction({
        title: `Nonaktifkan akun ${user.name}?`,
        message: "Akun ini tidak bisa masuk sampai diaktifkan lagi oleh admin",
        confirmLabel: "Ya, nonaktifkan",
      });
      if (!ok) {
        return;
      }
      disableUser.mutate(undefined, {
        onSuccess: () =>
          push({
            kind: "success",
            message: `Akun ${user.name} dinonaktifkan`,
          }),
        onError: (err) => push({ kind: "error", message: disableError(err) }),
      });
      return;
    }
    enableUser.mutate(undefined, {
      onSuccess: () =>
        push({
          kind: "success",
          message: `Akun ${user.name} aktif kembali`,
        }),
      onError: (err) => push({ kind: "error", message: enableError(err) }),
    });
  };

  const handleResend = () => {
    resend.mutate(
      { email: user.email },
      {
        onSuccess: () =>
          push({
            kind: "success",
            message: `Kalau ${user.email} butuh verifikasi, tautannya lagi kami kirim`,
          }),
        onError: (err) => push({ kind: "error", message: friendlyError(err) }),
      },
    );
  };

  return (
    <tr className="border-t border-border transition-colors hover:bg-muted/30">
      <td className="px-4 py-3 font-bold whitespace-nowrap">{user.name}</td>
      <td className="px-4 py-3 text-muted-foreground">{user.email}</td>
      <td className="px-4 py-3">
        <Badge
          variant={isStaff ? "default" : "secondary"}
          className={cn(
            "rounded-none text-[10px] font-bold tracking-[0.15em] uppercase",
            isStaff && "bg-volt text-volt-foreground",
          )}
        >
          {ROLE_LABEL[user.role]}
        </Badge>
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <Badge
          variant={verified ? "default" : "outline"}
          className={cn(
            "rounded-none text-[10px] font-bold tracking-[0.15em] uppercase",
            verified
              ? "bg-volt text-volt-foreground"
              : "border-border text-muted-foreground",
          )}
        >
          {verified ? "Terverifikasi" : "Belum"}
        </Badge>
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <span
          className={cn(
            "text-xs font-bold tracking-widest uppercase",
            isActive ? "text-foreground" : "text-danger",
          )}
        >
          {isActive ? "Aktif" : "Nonaktif"}
        </span>
      </td>
      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
        {formatTanggal(user.createdAt)}
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end">
          {!verified ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={handleResend}
              className="rounded-none text-[11px] font-bold tracking-wider whitespace-nowrap uppercase"
            >
              {resend.isPending ? "Mengirim…" : "Kirim verifikasi"}
            </Button>
          ) : null}
          <button
            ref={triggerRef}
            type="button"
            disabled={busy}
            onClick={openMenu}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className={cn(
              "flex items-center gap-1 border border-border px-2.5 py-1.5 text-[11px] font-bold tracking-wider text-foreground uppercase transition-colors hover:border-volt hover:text-volt",
              !verified && "ml-2",
            )}
          >
            Aksi
            <ChevronDown
              className={cn(
                "size-3 transition-transform",
                menuOpen && "rotate-180",
              )}
              strokeWidth={2.5}
            />
          </button>
          {menuOpen
            ? createPortal(
                <div
                  ref={menuRef}
                  role="menu"
                  style={{ top: menuPos.top, left: menuPos.left }}
                  className="fixed z-50 w-48 border border-border bg-card shadow-lg"
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={busy || isProtectedTarget || !viewerIsSuperAdmin}
                    title={lockedHint}
                    onClick={() => {
                      setMenuOpen(false);
                      handleToggleRole();
                    }}
                    className="block w-full px-4 py-2.5 text-left text-xs font-bold tracking-wider text-foreground uppercase transition-colors hover:bg-muted disabled:opacity-50"
                  >
                    {roleActionLabel}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={busy || isProtectedTarget}
                    title={isProtectedTarget ? PROTECTED_HINT : undefined}
                    onClick={() => {
                      setMenuOpen(false);
                      handleToggleActive();
                    }}
                    className={cn(
                      "block w-full px-4 py-2.5 text-left text-xs font-bold tracking-wider uppercase transition-colors hover:bg-muted",
                      isActive ? "text-danger" : "text-foreground",
                    )}
                  >
                    {isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={
                      busy ||
                      isActive ||
                      isProtectedTarget ||
                      !viewerIsSuperAdmin
                    }
                    title={
                      lockedHint ??
                      (isActive
                        ? "Nonaktifkan akun dulu sebelum dihapus"
                        : "Hapus akun secara permanen")
                    }
                    onClick={() => {
                      setMenuOpen(false);
                      handleDelete();
                    }}
                    className="block w-full px-4 py-2.5 text-left text-xs font-bold tracking-wider text-danger uppercase transition-colors hover:bg-muted disabled:opacity-50"
                  >
                    Hapus akun
                  </button>
                </div>,
                document.body,
              )
            : null}
        </div>
      </td>
    </tr>
  );
}
