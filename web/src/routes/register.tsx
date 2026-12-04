import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRegister } from "../lib/api/hooks";
import { useSession } from "../lib/session/store";
import { useMergeGuestCart } from "../lib/cart/guestCart";
import { applyFormError } from "../lib/forms";
import { Field } from "../components/forms/Field";
import { GuestSessionError } from "../lib/auth/GuestSessionError";
import { requireGuest } from "../lib/auth/guest";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const registerSchema = z.object({
  email: z.string().email("Masukkan email yang valid"),
  name: z.string().min(2, "Masukkan nama kamu").max(120),
  password: z.string().min(8, "Minimal 8 karakter").max(128),
});

type RegisterValues = z.infer<typeof registerSchema>;

const inputClass =
  "w-full border border-input bg-card px-4 py-2.5 text-sm text-card-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

export const Route = createFileRoute("/register")({
  beforeLoad: requireGuest,
  errorComponent: GuestSessionError,
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const register = useRegister();
  const mergeGuestCart = useMergeGuestCart();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = form.handleSubmit((values) =>
    register.mutate(values, {
      onSuccess: (session) => {
        useSession.getState().setTokens(session.tokens);
        mergeGuestCart.mutate(undefined, {
          onSettled: () => void navigate({ to: "/" }),
        });
      },
      onError: (error) => {
        applyFormError(form, error, undefined, {
          409: "Email ini sudah terdaftar. Coba masuk saja.",
        });
      },
    }),
  );

  return (
    <div className="grid min-h-[calc(100svh-3.75rem)] md:grid-cols-2">
      <div className="texture-dots relative hidden overflow-hidden border-r border-border md:block">
        <p
          aria-hidden
          className="text-outline absolute top-1/2 left-1/2 w-full -translate-x-1/2 -translate-y-1/2 text-center font-display text-[clamp(5rem,12vw,11rem)] leading-[0.9] uppercase opacity-30 select-none"
        >
          Gabung
          <br />
          <span className="text-outline-volt">Beli.</span>
        </p>
        <p className="absolute bottom-8 left-8 text-xs font-bold tracking-[0.3em] text-muted-foreground uppercase">
          FT UNESA Store
        </p>
      </div>

      <div className="flex items-center justify-center px-4 py-16 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="w-full max-w-sm"
        >
          <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
            Akun baru
          </p>
          <h1 className="mt-2 font-display text-4xl tracking-wide uppercase">
            Daftar
          </h1>
          <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
            <Field label="Nama" error={form.formState.errors.name?.message}>
              <input
                autoComplete="name"
                className={inputClass}
                {...form.register("name")}
              />
            </Field>
            <Field label="Email" error={form.formState.errors.email?.message}>
              <input
                type="email"
                autoComplete="email"
                className={inputClass}
                {...form.register("email")}
              />
            </Field>
            <Field
              label="Password"
              error={form.formState.errors.password?.message}
            >
              <input
                type="password"
                autoComplete="new-password"
                className={inputClass}
                {...form.register("password")}
              />
            </Field>
            {form.formState.errors.root && (
              <p className="border border-destructive bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground">
                {form.formState.errors.root.message}
              </p>
            )}
            <button
              type="submit"
              disabled={register.isPending}
              className="inline-flex w-full items-center justify-center gap-2 bg-volt px-4 py-3.5 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
            >
              {register.isPending ? (
                "Membuat akun…"
              ) : (
                <>
                  Buat akun
                  <ArrowRight className="size-4" strokeWidth={2.5} />
                </>
              )}
            </button>
          </form>
          <p className="mt-6 text-sm text-muted-foreground">
            Sudah punya akun?{" "}
            <Link
              to="/login"
              search={{ returnTo: "/" }}
              className="font-bold text-volt underline-offset-4 hover:underline"
            >
              Masuk
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
