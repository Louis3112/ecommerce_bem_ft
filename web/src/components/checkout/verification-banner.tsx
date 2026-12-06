import { useResendVerification } from "../../lib/api/hooks";

export function VerificationBanner({
  emailUnverified,
  verificationOn,
  myEmail,
}: {
  emailUnverified: boolean | undefined;
  verificationOn: boolean;
  myEmail: string;
}) {
  const resend = useResendVerification();
  return (
    <>
      {emailUnverified && verificationOn && (
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border border-volt/50 bg-volt/10 p-5">
          <div>
            <p className="text-sm font-bold text-foreground">
              Verifikasi emailmu dulu
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Checkout baru kebuka setelah email{" "}
              <span className="font-mono text-foreground">{myEmail}</span>{" "}
              terverifikasi, coba cek kotak masukmu ya
            </p>
          </div>
          <button
            type="button"
            disabled={resend.isPending || resend.isSuccess}
            onClick={() => resend.mutate({ email: myEmail })}
            className="border border-volt px-5 py-2.5 text-xs font-bold tracking-widest text-volt uppercase transition-colors hover:bg-volt hover:text-volt-foreground disabled:opacity-50"
          >
            {resend.isPending
              ? "Mengirim…"
              : resend.isSuccess
                ? "Tautan terkirim"
                : "Kirim ulang tautan"}
          </button>
        </div>
      )}
    </>
  );
}
