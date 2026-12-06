import { Link } from "@tanstack/react-router";
import { ArrowUp, Clock, Mail, MapPin } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useStoreStatus } from "../../lib/api/hooks";
import { useShowGuestLinks } from "../../lib/auth/guest";
import { useToasts } from "../ui/Toasts";

function DropListForm() {
  const { push } = useToasts();
  const [email, setEmail] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;
    push({
      kind: "success",
      message:
        "Emailmu sudah tercatat, nanti kami kabari kalau ada produk baru",
    });
    setEmail("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-md flex-col gap-3 sm:flex-row"
    >
      <input
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Alamat email"
        aria-label="Alamat email"
        className="w-full border border-volt-foreground/60 bg-transparent px-4 py-3 text-sm text-volt-foreground outline-none placeholder:text-placeholder focus-visible:border-volt-foreground focus-visible:ring-2 focus-visible:ring-volt-foreground/30"
      />
      <button
        type="submit"
        className="shrink-0 bg-foreground px-6 py-3 text-sm font-bold tracking-widest text-background uppercase transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
      >
        Daftar
      </button>
    </form>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const FOOTER_SOCIALS = [
  {
    label: "@info.ftunesa",
    detail: "Fakultas Teknik UNESA",
    href: "https://instagram.com/info.ftunesa",
  },
  {
    label: "@bemftunesa",
    detail: "BEM Fakultas Teknik",
    href: "https://instagram.com/bemftunesa",
  },
];

const DEFAULT_PICKUP_LOCATION = "Kampus 1 Ketintang, Surabaya 60231";
const DEFAULT_PICKUP_HOURS = "Senin–Jumat 09.00–16.00";

export function Footer() {
  const showGuestLinks = useShowGuestLinks();
  const { data: storeStatus } = useStoreStatus();
  const year = new Date().getFullYear();
  const pickupLocation =
    storeStatus?.pickupLocation?.trim() || DEFAULT_PICKUP_LOCATION;
  const pickupHours = storeStatus?.pickupHours?.trim() || DEFAULT_PICKUP_HOURS;

  return (
    <footer className="border-t border-border bg-background">
      <section className="texture-dots-dark bg-volt text-volt-foreground">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-display text-3xl leading-none tracking-wide uppercase sm:text-4xl">
              Info produk baru
            </p>
            <p className="mt-3 max-w-sm text-sm text-volt-foreground">
              Daftarkan emailmu biar langsung dapat kabar saat ada merch baru
              atau stok dibuka lagi
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <DropListForm />
            <p className="font-mono text-xs text-volt-foreground">
              Tanpa spam, bisa berhenti berlangganan kapan saja
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-xl tracking-wide text-foreground uppercase">
            FT UNESA <span className="text-volt">Store</span>
          </p>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            Merchandise resmi Fakultas Teknik Universitas Negeri Surabaya
          </p>
          <address className="mt-5 space-y-3 text-sm text-muted-foreground not-italic">
            <a
              href="https://maps.google.com/?q=Fakultas+Teknik+Universitas+Negeri+Surabaya+Ketintang"
              target="_blank"
              rel="noreferrer"
              className="group flex items-start gap-2 transition-colors hover:text-foreground"
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-volt" />
              <span>
                {pickupLocation}
                <span className="block text-xs text-muted-foreground/70 transition-colors group-hover:text-volt">
                  Buka di Google Maps
                </span>
              </span>
            </a>
            <p className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-volt" />
              <span>
                Jam counter{" "}
                <span className="font-mono text-foreground">{pickupHours}</span>
              </span>
            </p>
            <a
              href="mailto:ft@unesa.ac.id"
              className="flex items-center gap-2 transition-colors hover:text-foreground"
            >
              <Mail className="h-4 w-4 shrink-0 text-volt" />
              <span className="font-mono text-foreground">ft@unesa.ac.id</span>
            </a>
          </address>
        </div>

        <nav aria-label="Belanja">
          <p className="text-xs font-bold tracking-[0.25em] text-foreground uppercase">
            Belanja
          </p>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li>
              <Link
                to="/katalog"
                search={{}}
                className="link-sweep transition-colors hover:text-foreground"
              >
                Katalog
              </Link>
            </li>
            <li>
              <Link
                to="/cart"
                className="link-sweep transition-colors hover:text-foreground"
              >
                Keranjang
              </Link>
            </li>
            <li>
              <Link
                to="/orders"
                className="link-sweep transition-colors hover:text-foreground"
              >
                Pesanan saya
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Akun">
          <p className="text-xs font-bold tracking-[0.25em] text-foreground uppercase">
            Akun
          </p>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            {showGuestLinks && (
              <>
                <li>
                  <Link
                    to="/login"
                    search={{ returnTo: "/" }}
                    className="link-sweep transition-colors hover:text-foreground"
                  >
                    Masuk
                  </Link>
                </li>
                <li>
                  <Link
                    to="/register"
                    search={{}}
                    className="link-sweep transition-colors hover:text-foreground"
                  >
                    Daftar akun
                  </Link>
                </li>
              </>
            )}
            <li>
              <a
                href="mailto:ft@unesa.ac.id"
                className="link-sweep transition-colors hover:text-foreground"
              >
                Butuh bantuan? Email kami
              </a>
            </li>
          </ul>
        </nav>

        <nav aria-label="Komunitas">
          <p className="text-xs font-bold tracking-[0.25em] text-foreground uppercase">
            Komunitas
          </p>
          <ul className="mt-4 space-y-4 text-sm">
            {FOOTER_SOCIALS.map((social) => (
              <li key={social.href}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-border text-muted-foreground transition-colors group-hover:border-volt group-hover:text-volt">
                    <InstagramIcon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block font-mono text-foreground transition-colors group-hover:text-volt">
                      {social.label}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {social.detail}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="relative overflow-hidden">
        <div className="mx-auto flex max-w-7xl items-end justify-between px-4 pt-10 sm:px-6">
          <p className="font-display text-[clamp(3.5rem,13vw,11rem)] leading-[0.85] text-outline opacity-60 transition-opacity duration-500 select-none hover:opacity-100">
            FT UNESA
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="mb-2 flex shrink-0 items-center gap-2 border border-border px-4 py-2.5 text-xs font-bold tracking-widest text-muted-foreground uppercase transition-colors hover:border-volt hover:text-volt active:scale-[0.97]"
          >
            Ke atas
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {year} FT UNESA Store, dikelola BEM Fakultas Teknik, Universitas
            Negeri Surabaya
          </p>
          <a
            href="https://ft.unesa.ac.id"
            target="_blank"
            rel="noreferrer"
            className="link-sweep w-fit transition-colors hover:text-foreground"
          >
            ft.unesa.ac.id
          </a>
        </div>
      </div>
    </footer>
  );
}
