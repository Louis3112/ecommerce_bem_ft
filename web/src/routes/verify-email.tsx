import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, CircleCheck, CircleX, LoaderCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import { useVerifyEmail } from "../lib/api/hooks";
import { friendlyError } from "../lib/errors";
import { AuthLayout } from "../components/forms/AuthLayout";

export const Route = createFileRoute("/verify-email")({
  validateSearch: (search: Record<string, unknown>): { token: string } => ({
    token: typeof search.token === "string" ? search.token : "",
  }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const { token } = Route.useSearch();
  const verify = useVerifyEmail();
  const fired = useRef(false);

  useEffect(() => {
    if (token && !fired.current) {
      fired.current = true;
      verify.mutate({ token });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (!token) {
    return (
      <AuthLayout
        eyebrow="Akun"
        title="Tautan tidak valid"
        word="Tautan"
        wordAccent="Tidak Valid."
      >
        <p className="-mt-4 text-sm text-muted-foreground">
          Tautan verifikasi ini tidak lengkap. Buka tautan dari email yang kami
          kirim, atau minta tautan baru.
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          <Link
            to="/login"
            search={{ returnTo: "/" }}
            className="font-bold text-volt underline-offset-4 hover:underline"
          >
            Kembali masuk
          </Link>
        </p>
      </AuthLayout>
    );
  }

  if (verify.isPending || !fired.current) {
    return (
      <AuthLayout
        eyebrow="Akun"
        title="Memverifikasi"
        word="Tunggu"
        wordAccent="Sebentar."
      >
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <LoaderCircle className="size-5 animate-spin text-volt" />
          Sedang memverifikasi emailmu…
        </div>
      </AuthLayout>
    );
  }

  if (verify.isError) {
    return (
      <AuthLayout
        eyebrow="Akun"
        title="Verifikasi gagal"
        word="Gagal"
        wordAccent="Verifikasi."
      >
        <div className="border border-destructive bg-destructive p-5 text-destructive-foreground">
          <div className="flex items-center gap-3">
            <CircleX className="size-5 shrink-0" />
            <p className="text-sm font-bold">
              {friendlyError(verify.error, {
                401: "Tautan ini sudah tidak berlaku atau sudah dipakai.",
              })}
            </p>
          </div>
          <p className="mt-2 text-xs opacity-80">
            Tautan verifikasi hanya berlaku sekali dan punya batas waktu. Masuk
            lalu minta tautan verifikasi baru.
          </p>
        </div>
        <Link
          to="/login"
          search={{ returnTo: "/" }}
          className="mt-6 inline-flex items-center gap-2 bg-volt px-6 py-3 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5"
        >
          Masuk
          <ArrowRight className="size-4" strokeWidth={2.5} />
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Akun"
      title="Email terverifikasi"
      word="Email"
      wordAccent="Aktif."
    >
      <div className="border border-border bg-card p-6 text-center">
        <CircleCheck className="mx-auto size-8 text-volt" strokeWidth={2} />
        <p className="mt-4 text-sm text-muted-foreground">
          Emailmu sudah terverifikasi. Sekarang kamu bisa checkout pesananmu.
        </p>
      </div>
      <Link
        to="/katalog"
        search={{}}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 bg-volt px-4 py-3.5 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5"
      >
        Mulai belanja
        <ArrowRight className="size-4" strokeWidth={2.5} />
      </Link>
    </AuthLayout>
  );
}
