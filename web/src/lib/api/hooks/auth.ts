import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "../fetch";
import { unwrap, type PathBody } from "../envelope";
import type { components } from "../schema";

type Session = components["schemas"]["AuthSessionDto"];
type MeUser = components["schemas"]["UserDto"];
type LoginBody = PathBody<"/auth/login", "post">;
type RegisterBody = PathBody<"/auth/register", "post">;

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
  return useQuery({
    queryKey: sessionKeys.me,
    queryFn: () => unwrap<MeUser>(api.GET("/auth/me")),
    enabled,
    staleTime: 60_000,
    retry: false,
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: (body: { refreshToken: string }) =>
      api.POST("/auth/logout", { body }).then(() => undefined as void),
  });
}
