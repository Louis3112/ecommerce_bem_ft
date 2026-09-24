import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useLogin } from "../lib/api/hooks";
import { useSession } from "../lib/session/store";
import { fieldErrors } from "../lib/api/client";
import { Field } from "../components/forms/Field";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

type LoginValues = z.infer<typeof loginSchema>;

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { returnTo: string } => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : "/",
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { returnTo } = Route.useSearch();
  const login = useLogin();
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: (session) => {
        useSession.getState().setTokens(session.tokens);
        void navigate({ to: returnTo });
      },
      onError: (error) => {
        for (const [field, message] of Object.entries(fieldErrors(error))) {
          form.setError(field as keyof LoginValues, { message });
        }

        if (Object.keys(fieldErrors(error)).length === 0) {
          form.setError("root", { message: String(error) });
        }
      },
    }),
  );

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field label="Email" error={form.formState.errors.email?.message}>
          <input
            type="email"
            autoComplete="email"
            className="w-full rounded-md border border-zinc-300 px-3 py-2"
            {...form.register("email")}
          />
        </Field>
        <Field label="Password" error={form.formState.errors.password?.message}>
          <input
            type="password"
            autoComplete="current-password"
            className="w-full rounded-md border border-zinc-300 px-3 py-2"
            {...form.register("password")}
          />
        </Field>
        {form.formState.errors.root && (
          <p className="text-sm text-red-600">
            {form.formState.errors.root.message}
          </p>
        )}
        <button
          type="submit"
          disabled={login.isPending}
          className="w-full rounded-md bg-zinc-900 px-3 py-2 text-white disabled:opacity-50"
        >
          {login.isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-4 text-sm text-zinc-600">
        No account yet?{" "}
        <Link to="/register" className="underline">
          Register
        </Link>
      </p>
    </div>
  );
}
