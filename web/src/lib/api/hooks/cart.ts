import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../fetch";
import { unwrap, type PathBody } from "../envelope";
import type { components } from "../schema";
import { useSession } from "../../session/store";
import { useGuestCart, type GuestCartLine } from "../../cart/guestCart";
import { useGuestResolvedCart } from "../../cart/useGuestResolvedCart";

type CartData = components["schemas"]["CartDto"];
type AddItemBody = PathBody<"/cart/items", "post">;
type UpdateItemBody = PathBody<"/cart/items/{variantId}", "patch">;

export const cartKeys = {
  all: ["cart"] as const,
};

function useIsAuthed(): boolean {
  // Only treat the session as authed once an access token actually exists; a
  // persisted refresh token alone can't authorize the /cart call.
  return useSession((state) => !!state.accessToken);
}

/**
 * The current cart. Logged-in users get the backend cart (react-query); guests
 * get their localStorage cart resolved against live catalog data. Both return a
 * `CartDto`-shaped result so consumers never branch on auth.
 */
export function useCart(enabled: boolean) {
  const isAuthed = useIsAuthed();
  const backend = useQuery({
    queryKey: cartKeys.all,
    queryFn: () => unwrap<CartData>(api.GET("/cart")),
    enabled: enabled && isAuthed,
    staleTime: 0,
  });
  const guest = useGuestResolvedCart();

  return isAuthed ? backend : guest;
}

function invalidateCart(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: cartKeys.all });
}

export interface AddItemInput extends AddItemBody {
  /** Display snapshot for the guest cart; ignored when logged in. */
  guest?: Omit<GuestCartLine, "variantId" | "quantity">;
}

export function useAddItem() {
  const queryClient = useQueryClient();
  const isAuthed = useIsAuthed();
  const guestAdd = useGuestCart((state) => state.addItem);

  return useMutation({
    mutationFn: async ({
      guest,
      ...body
    }: AddItemInput): Promise<CartData | void> => {
      if (!isAuthed) {
        guestAdd({
          variantId: body.variantId,
          quantity: body.quantity ?? 1,
          sku: guest?.sku ?? "",
          productName: guest?.productName ?? "",
          productSlug: guest?.productSlug ?? "",
          size: guest?.size,
          color: guest?.color,
          model: guest?.model,
          imageUrl: guest?.imageUrl,
        });
        return;
      }
      return unwrap<CartData>(api.POST("/cart/items", { body }));
    },
    onSuccess: () => {
      if (isAuthed) invalidateCart(queryClient);
    },
  });
}

export function useUpdateItem(variantId: string) {
  const queryClient = useQueryClient();
  const isAuthed = useIsAuthed();
  const setQuantity = useGuestCart((state) => state.setQuantity);

  return useMutation({
    mutationFn: async (body: UpdateItemBody): Promise<CartData | void> => {
      if (!isAuthed) {
        setQuantity(variantId, body.quantity);
        return;
      }
      return unwrap<CartData>(
        api.PATCH("/cart/items/{variantId}", {
          params: { path: { variantId } },
          body,
        }),
      );
    },
    onSuccess: () => {
      if (isAuthed) invalidateCart(queryClient);
    },
  });
}

export function useRemoveItem() {
  const queryClient = useQueryClient();
  const isAuthed = useIsAuthed();
  const removeItem = useGuestCart((state) => state.removeItem);

  return useMutation({
    mutationFn: async (variantId: string): Promise<CartData | void> => {
      if (!isAuthed) {
        removeItem(variantId);
        return;
      }
      return unwrap<CartData>(
        api.DELETE("/cart/items/{variantId}", {
          params: { path: { variantId } },
        }),
      );
    },
    onSuccess: () => {
      if (isAuthed) invalidateCart(queryClient);
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();
  const isAuthed = useIsAuthed();
  const clear = useGuestCart((state) => state.clear);

  return useMutation({
    mutationFn: async (): Promise<void> => {
      if (!isAuthed) {
        clear();
        return;
      }
      await api.DELETE("/cart");
    },
    onSuccess: () => {
      if (isAuthed) invalidateCart(queryClient);
    },
  });
}
