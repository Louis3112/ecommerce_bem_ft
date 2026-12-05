import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { type ProductSummary } from "./products";
import { ProductPanel } from "./ProductPanel";
import { HEADLINE, MANIFESTO } from "./manifesto";

export function OneShotStatic({
  products,
  showGuestLinks,
}: {
  products: ProductSummary[];
  showGuestLinks: boolean;
}) {
  return (
    <div>
      <section className="texture-dots relative flex min-h-[calc(100svh-6.5rem)] flex-col justify-center overflow-hidden border-b border-border px-4 sm:px-6">
        <p
          aria-hidden
          className="text-outline-volt pointer-events-none absolute top-1/2 right-[-4%] -translate-y-1/2 font-display text-[clamp(14rem,38vw,30rem)] leading-none opacity-40 select-none"
        >
          FT
        </p>
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <h1 className="max-w-3xl font-display text-[clamp(2.5rem,8vw,6.5rem)] leading-[0.95] tracking-wide uppercase">
            {HEADLINE.map((line, index) => (
              <span
                key={line}
                className={cn(
                  "block",
                  index === 1 && "text-volt",
                  index === 2 && "text-outline-volt",
                )}
              >
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-8 max-w-md text-base text-muted-foreground sm:text-lg">
            Kaos, hoodie, dan aksesoris resmi FT UNESA. Dipesan online, diambil
            di counter atau diantar.
          </p>
          <Link
            to="/katalog"
            search={{}}
            className="mt-10 inline-flex items-center gap-2 bg-volt px-8 py-4 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5"
          >
            Lihat katalog
            <ArrowDown className="size-4" strokeWidth={2.5} />
          </Link>
        </div>
      </section>

      <section className="texture-dots border-b border-border bg-background px-4 py-24 sm:px-6">
        <p className="mx-auto max-w-4xl text-center font-display text-3xl leading-[1.1] tracking-wide uppercase sm:text-5xl">
          {MANIFESTO.map((entry, index) => (
            <span
              key={index}
              className={cn("inline-block", entry.volt && "text-volt")}
            >
              {entry.word}
              {index < MANIFESTO.length - 1 ? " " : ""}
            </span>
          ))}
        </p>
      </section>

      {products.length > 0 && (
        <section className="border-b border-border bg-background py-16">
          <div className="mx-auto mb-8 flex max-w-7xl items-center justify-between px-4 sm:px-6">
            <p className="flex items-center gap-3 text-xs font-bold tracking-[0.3em] text-volt uppercase">
              Barang Terbaru
            </p>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.3em] text-muted-foreground uppercase">
              Geser
              <ArrowRight className="size-3" strokeWidth={2.5} />
            </p>
          </div>
          <div className="flex h-[70vh] snap-x snap-mandatory overflow-x-auto border-y border-border">
            {products.map((product, index) => (
              <ProductPanel
                key={product.id}
                product={product}
                index={index}
                total={products.length}
              />
            ))}
          </div>
        </section>
      )}

      <section className="bg-volt px-4 py-24 text-center text-volt-foreground sm:px-6">
        <p className="font-display text-[clamp(2.5rem,8vw,6rem)] leading-none tracking-wide uppercase">
          Stok terbatas. Siapa cepat, dia dapat.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/katalog"
            search={{}}
            className="inline-flex items-center gap-2 border-2 border-volt-foreground px-8 py-4 text-sm font-bold tracking-widest uppercase transition-transform hover:-translate-y-0.5"
          >
            Lihat katalog
            <ArrowRight className="size-4" strokeWidth={2.5} />
          </Link>
          {showGuestLinks && (
            <Link
              to="/register"
              className="px-8 py-4 text-sm font-bold tracking-widest uppercase underline underline-offset-4"
            >
              Daftar akun
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
