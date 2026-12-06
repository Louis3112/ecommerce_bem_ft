import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/fetch";
import { unwrap } from "../api/envelope";
import type { components } from "../api/schema";

type CartData = components["schemas"]["CartDto"];

/**
 * Display metadata snapshotted when a guest adds a line, so the cart can render
 * without re-fetching every product. Price and stock are deliberately NOT here:
 * those are re-resolved from the catalog at render time so they never go stale.
 */
export interface GuestCartLine {
  variantId: string;
  quantity: number;
  sku: string;
  productName: string;
  productSlug: string;
  size?: string;
  color?: string;
  model?: string;
  imageUrl?: string;
}

interface GuestCartState {
  items: Record<string, GuestCartLine>;
  addItem: (line: GuestCartLine) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
}

export const useGuestCart = create<GuestCartState>()(
  persist(
    (set) => ({
      items: {},
      addItem: (line) =>
        set((state) => {
          const existing = state.items[line.variantId];
          return {
            items: {
              ...state.items,
              [line.variantId]: {
                ...line,
                quantity: (existing?.quantity ?? 0) + line.quantity,
              },
            },
          };
        }),
      setQuantity: (variantId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            const { [variantId]: _removed, ...rest } = state.items;
            return { items: rest };
          }
          const existing = state.items[variantId];
          if (!existing) return state;
          return {
            items: { ...state.items, [variantId]: { ...existing, quantity } },
          };
        }),
      removeItem: (variantId) =>
        set((state) => {
          const { [variantId]: _removed, ...rest } = state.items;
          return { items: rest };
        }),
      clear: () => set({ items: {} }),
    }),
    {
      name: "ft-unesa.guestCart",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        for (const line of Object.values(state.items)) {
          if (line.imageUrl && /example\.com/.test(line.imageUrl)) {
            state.removeItem(line.variantId);
          }
        }
      },
    },
  ),
);

export function useGuestCartCount(): number {
  return useGuestCart((state) =>
    Object.values(state.items).reduce((sum, line) => sum + line.quantity, 0),
  );
}

/** Sequential: a line that fails to migrate stays local, so it's retried next login. */
export function useMergeGuestCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<void> => {
      const lines = Object.values(useGuestCart.getState().items);
      if (lines.length === 0) return;

      const failed: string[] = [];
      for (const line of lines) {
        try {
          await unwrap<CartData>(
            api.POST("/cart/items", {
              body: { variantId: line.variantId, quantity: line.quantity },
            }),
          );
          useGuestCart.getState().removeItem(line.variantId);
        } catch {
          failed.push(line.variantId);
        }
      }

      if (failed.length > 0) {
        throw new Error(
          `${failed.length} barang gagal dipindahkan ke keranjang akun`,
        );
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}
