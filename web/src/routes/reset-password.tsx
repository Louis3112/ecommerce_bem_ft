import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CircleCheck } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useResetPassword } from "../lib/api/hooks";
import { applyFormError } from "../lib/forms";
import { Field } from "../components/forms/Field";
import { AuthLayout, authInputClass } from "../components/forms/AuthLayout";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>): { token: string } => ({
    token: typeof search.token === "string" ? search.token : "",
  }),
  component: ResetPasswordPage,
});

const schema = z.object({
  newPassword: z.string().min(8, "Minimal 8 karakter").max(128),
});

type Values = z.infer<typeof schema>;

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token } = Route.useSearch();
  const reset = useResetPassword();
  const form = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit((values) =>
    reset.mutate(
      { token, newPassword: values.newPassword },
      {
        onError: (error) => {
          applyFormError(form, error, undefined, {
            400: "Tautan ini sudah tidak berlaku. Minta tautan baru ya.",
            404: "Tautan ini sudah tidak berlaku. Minta tautan baru ya.",
          });
        },
      },
    ),
  );

  if (!token) {
    return (
      <AuthLayout
        eyebrow="Akun"
        title="Tautan tidak valid"
        word="Tautan"
        wordAccent="Kedaluwarsa."
      >
        <p className="-mt-4 text-sm text-muted-foreground">
          Tautan reset ini tidak lengkap atau sudah tidak berlaku. Minta tautan
          baru untuk mengatur ulang passwordmu.
        </p>
        <Link
          to="/forgot-password"
          className="mt-6 inline-flex items-center gap-2 bg-volt px-6 py-3 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5"
        >
          Minta tautan baru
          <ArrowRight className="size-4" strokeWidth={2.5} />
        </Link>
      </AuthLayout>
    );
  }

  if (reset.isSuccess) {
    return (
      <AuthLayout
        eyebrow="Akun"
        title="Password diganti"
        word="Berhasil"
        wordAccent="Diganti."
      >
        <div className="border border-border bg-card p-6 text-center">
          <CircleCheck className="mx-auto size-8 text-volt" strokeWidth={2} />
          <p className="mt-4 text-sm text-muted-foreground">
            Password barumu sudah aktif. Semua sesi sebelumnya sudah keluar,
            jadi silakan masuk lagi.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            void navigate({ to: "/login", search: { returnTo: "/" } })
          }
          className="mt-6 inline-flex w-full items-center justify-center gap-2 bg-volt px-4 py-3.5 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5"
        >
          Masuk sekarang
          <ArrowRight className="size-4" strokeWidth={2.5} />
        </button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Akun"
      title="Password baru"
      word="Password"
      wordAccent="Baru."
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field
          label="Password baru"
          error={form.formState.errors.newPassword?.message}
        >
          <input
            type="password"
            autoComplete="new-password"
            className={authInputClass}
            {...form.register("newPassword")}
          />
        </Field>
        {form.formState.errors.root && (
          <p className="border border-destructive bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground">
            {form.formState.errors.root.message}
          </p>
        )}
        <button
          type="submit"
          disabled={reset.isPending}
          className="inline-flex w-full items-center justify-center gap-2 bg-volt px-4 py-3.5 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
        >
          {reset.isPending ? (
            "Menyimpan…"
          ) : (
            <>
              Simpan password baru
              <ArrowRight className="size-4" strokeWidth={2.5} />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
