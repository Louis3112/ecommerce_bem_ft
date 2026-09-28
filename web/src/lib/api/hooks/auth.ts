import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../fetch";
import { unwrap, type PathBody } from "../envelope";
import { useSession } from "../../session/store";
import type { components } from "../schema";

type Session = components["schemas"]["AuthSessionDto"];
type MeUser = components["schemas"]["UserDto"];
type Providers = components["schemas"]["AuthProvidersDto"];
type LoginBody = PathBody<"/auth/login", "post">;
type RegisterBody = PathBody<"/auth/register", "post">;
type ForgotBody = PathBody<"/auth/password/forgot", "post">;
type ResetBody = PathBody<"/auth/password/reset", "post">;
type VerifyEmailBody = PathBody<"/auth/email/verify", "post">;
type ResendBody = PathBody<"/auth/email/resend", "post">;

export const sessionKeys = {
  me: ["session", "me"] as const,
};

export function useLogin() {
  return useMutation({
    mutationFn: (body: LoginBody) =>
      unwrap<Session>(api.POST("/auth/login", { body })),
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (body: RegisterBody) =>
      unwrap<Session>(api.POST("/auth/register", { body })),
  });
}

export function useMe(enabled: boolean) {
  const hasAccessToken = useSession((state) => !!state.accessToken);
  return useQuery({
    queryKey: sessionKeys.me,
    queryFn: () => unwrap<MeUser>(api.GET("/auth/me")),
    enabled: enabled && hasAccessToken,
    staleTime: 60_000,
    retry: false,
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { refreshToken: string }) =>
      api.POST("/auth/logout", { body }).then(() => undefined as void),
    onSettled: () => {
      queryClient.removeQueries({ queryKey: sessionKeys.me });
      queryClient.removeQueries({ queryKey: ["cart"] });
    },
  });
}

export function useProviders() {
  return useQuery({
    queryKey: ["auth", "providers"] as const,
    queryFn: () => unwrap<Providers>(api.GET("/auth/providers")),
    staleTime: 300_000,
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (body: ForgotBody) =>
      unwrap<{ message: string }>(api.POST("/auth/password/forgot", { body })),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (body: ResetBody) =>
      unwrap<{ message: string }>(api.POST("/auth/password/reset", { body })),
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: (body: VerifyEmailBody) =>
      unwrap<{ message: string }>(api.POST("/auth/email/verify", { body })),
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: (body: ResendBody) =>
      unwrap<{ message: string }>(api.POST("/auth/email/resend", { body })),
  });
}
