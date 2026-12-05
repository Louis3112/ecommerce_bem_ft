import { useQuery } from "@tanstack/react-query";
import { api } from "../fetch";
import { unwrap } from "../envelope";
import type { components } from "../schema";

type ProvidersData = components["schemas"]["PaymentProvidersDto"];
type StoreStatusData = components["schemas"]["StoreStatusDto"];

export const paymentKeys = {
  providers: ["payments", "providers"] as const,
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
