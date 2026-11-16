import { useQuery } from "@tanstack/react-query";
import { api } from "../fetch";
import { unwrap } from "../envelope";
import type { components } from "../schema";

type ProvidersData = components["schemas"]["PaymentProvidersDto"];
type FeeData = components["schemas"]["FeePreviewDto"];
type StoreStatusData = components["schemas"]["StoreStatusDto"];

export const paymentKeys = {
  providers: ["payments", "providers"] as const,
  fee: (method: string, amount: number) =>
    ["payments", "fee", method, amount] as const,
  storeStatus: ["store", "status"] as const,
};

export function usePaymentProviders() {
  return useQuery({
    queryKey: paymentKeys.providers,
    queryFn: () => unwrap<ProvidersData>(api.GET("/payments/providers")),
    staleTime: 300_000,
  });
}

/** Public store flags checkout needs, plus where and when pickup orders are collected. */
export function useStoreStatus() {
  return useQuery({
    queryKey: paymentKeys.storeStatus,
    queryFn: () => unwrap<StoreStatusData>(api.GET("/store/status")),
    staleTime: 300_000,
  });
}

/** Buyer-paid gateway fee for one pakasir method at one amount. Disabled when amount is 0. */
export function usePakasirFee(method: string | null, amount: number) {
  return useQuery({
    queryKey: paymentKeys.fee(method ?? "", amount),
    queryFn: () =>
      unwrap<FeeData>(
        api.GET("/payments/pakasir/fee", {
          params: { query: { method: method ?? "", amount } },
        }),
      ),
    enabled: method !== null && amount > 0,
    staleTime: 60_000,
    retry: false,
  });
}
