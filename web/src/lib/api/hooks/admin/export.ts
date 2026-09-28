import { useMutation } from "@tanstack/react-query";
import { useSession } from "../../../session/store";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

/** CSV export bypasses the typed client (schema types no success body): raw fetch -> browser download. */
export function useExportOrders() {
  return useMutation({
    mutationFn: async (status?: string): Promise<void> => {
      const token = useSession.getState().accessToken;
      const query = status ? `?status=${encodeURIComponent(status)}` : "";
      const response = await fetch(`${API_BASE}/admin/orders/export${query}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(body?.error?.message ?? "Gagal mengunduh data.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `pesanan${status ? `-${status}` : ""}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    },
  });
}
