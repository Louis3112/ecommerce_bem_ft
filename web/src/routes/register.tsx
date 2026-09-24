import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRegister } from "../lib/api/hooks";
import { useSession } from "../lib/session/store";
import { fieldErrors } from "../lib/api/client";
import { Field } from "../components/forms/Field";

const registerSchema = z.object({
  email: z.string().email("Enter a valid email"),
  name: z.string().min(2, "Enter your name").max(120),
  password: z.string().min(8, "At least 8 characters").max(128),
});

type RegisterValues = z.infer<typeof registerSchema>;

export const Route = createFileRoute("/register")({
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const register = useRegister();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = form.handleSubmit((values) =>
    register.mutate(values, {
      onSuccess: (session) => {
        useSession.getState().setTokens(session.tokens);
        void navigate({ to: "/" });
      },
      onError: (error) => {
        const fields = fieldErrors(error);

        for (const [field, message] of Object.entries(fields)) {
          form.setError(field as keyof RegisterValues, { message });
        }

        if (Object.keys(fields).length === 0) {
          form.setError("root", { message: String(error) });
        }
      },
    }),
  );

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Create account</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field label="Name" error={form.formState.errors.name?.message}>
          <input
            autoComplete="name"
            className="w-full rounded-md border border-zinc-300 px-3 py-2"
            {...form.register("name")}
          />
        </Field>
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
            autoComplete="new-password"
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
          disabled={register.isPending}
          className="w-full rounded-md bg-zinc-900 px-3 py-2 text-white disabled:opacity-50"
        >
          {register.isPending ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-4 text-sm text-zinc-600">
        Already have an account?{" "}
        <Link to="/login" search={{ returnTo: "/" }} className="underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
