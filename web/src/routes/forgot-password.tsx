import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, MailCheck } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useForgotPassword } from "../lib/api/hooks";
import { applyFormError } from "../lib/forms";
import { Field } from "../components/forms/Field";
import { AuthLayout, authInputClass } from "../components/forms/AuthLayout";

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPasswordPage,
});

const schema = z.object({
  email: z.string().email("Masukkan email yang valid"),
});

type Values = z.infer<typeof schema>;

function ForgotPasswordPage() {
  const forgot = useForgotPassword();
  const form = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit((values) =>
    forgot.mutate(values, {
      onError: (error) => {
        applyFormError(form, error);
      },
    }),
  );

  if (forgot.isSuccess) {
    return (
      <AuthLayout
        eyebrow="Akun"
        title="Cek emailmu"
        word="Cek"
        wordAccent="Email."
      >
        <div className="border border-border bg-card p-6 text-center">
          <MailCheck className="mx-auto size-8 text-volt" strokeWidth={2} />
          <p className="mt-4 text-sm text-muted-foreground">
            Kalau email itu terdaftar, tautan untuk mengatur ulang password
            sudah kami kirim. Tautannya berlaku terbatas, jadi segera dicek ya.
          </p>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Ingat passwordnya?{" "}
          <Link
            to="/login"
            search={{ returnTo: "/" }}
            className="font-bold text-volt underline-offset-4 hover:underline"
          >
            Masuk
          </Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Akun"
      title="Lupa password"
      word="Atur"
      wordAccent="Ulang."
    >
      <p className="-mt-4 mb-6 text-sm text-muted-foreground">
        Masukkan email akunmu, kami kirim tautan untuk mengatur ulang password.
      </p>
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field label="Email" error={form.formState.errors.email?.message}>
          <input
            type="email"
            autoComplete="email"
            className={authInputClass}
            {...form.register("email")}
          />
        </Field>
        {form.formState.errors.root && (
          <p className="border border-destructive bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground">
            {form.formState.errors.root.message}
          </p>
        )}
        <button
          type="submit"
          disabled={forgot.isPending}
          className="inline-flex w-full items-center justify-center gap-2 bg-volt px-4 py-3.5 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
        >
          {forgot.isPending ? (
            "Mengirim…"
          ) : (
            <>
              Kirim tautan reset
              <ArrowRight className="size-4" strokeWidth={2.5} />
            </>
          )}
        </button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        Ingat passwordnya?{" "}
        <Link
          to="/login"
          search={{ returnTo: "/" }}
          className="font-bold text-volt underline-offset-4 hover:underline"
        >
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
}
