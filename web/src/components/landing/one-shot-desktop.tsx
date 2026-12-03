import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";
import { type ProductSummary } from "./products";
import { ProductPanel } from "./ProductPanel";
import {
  EASE,
  HEADLINE,
  MANIFESTO,
  ManifestoWord,
  SplitChars,
} from "./manifesto";
import { useStripTravel } from "./use-strip-travel";

export function OneShotDesktop({
  products,
  showGuestLinks,
}: {
  products: ProductSummary[];
  showGuestLinks: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const travel = useStripTravel(stripRef);
  const { scrollYProgress: raw } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  // Pin to 0 within the hold so the sprung timeline can't drift the hero on
  // tiny scroll nudges; spring only engages past the threshold.
  const gated = useTransform(raw, (v) => (v < 0.06 ? 0 : v));
  const p = useSpring(gated, { stiffness: 92, damping: 28, mass: 0.38 });

  // Cursor position for the magnetic headline chars.
  const mx = useMotionValue(-1000);
  const my = useMotionValue(-1000);
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      mx.set(event.clientX);
      my.set(event.clientY);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [mx, my]);

  // ── ACT 1: ARRIVAL — hold hero frozen until .08, then FT exits + tagline leaves
  const ftScale = useTransform(p, [0.08, 0.14, 0.24], [1, 1.6, 5]);
  const ftOpacity = useTransform(p, [0.08, 0.18, 0.24], [1, 1, 0]);
  const heroExitY = useTransform(p, [0.2, 0.28], [0, -60]);
  const heroExitOpacity = useTransform(p, [0.2, 0.27], [1, 0]);
  const heroPointer = useTransform(p, (v) => (v < 0.22 ? "auto" : "none"));

  // ── ACT 2: CONVICTION (.3 → .58) — manifesto words light up one by one
  const manifestoVis = useTransform(p, [0.3, 0.36, 0.52, 0.58], [0, 1, 1, 0]);
  const manifestoY = useTransform(p, [0.3, 0.36, 0.52, 0.58], [40, 0, 0, -60]);

  // ── ACT 3: PROOF (.56 → .92) — fade in, full scrub, hold, then fade out
  const goodsVis = useTransform(p, [0.56, 0.62, 0.86, 0.92], [0, 1, 1, 0]);
  const goodsX = useTransform(p, [0.6, 0.86], [0, -travel]);
  const ghostX = useTransform(p, [0.6, 0.86], [0, -travel * 0.5]);
  const hairline = useTransform(p, [0.6, 0.86], [0, 1]);
  // Images counter-drift against the strip so they slide inside their frames
  // (inner parallax) instead of moving rigidly with the panels.
  const imgDrift = useTransform(p, [0.6, 0.86], ["-8%", "8%"]);
  const goodsPointer = useTransform(p, (v) =>
    v > 0.64 && v < 0.8 ? "auto" : "none",
  );

  // ── ACT 4: CALL (.9 → 1) — volt fades in only after goods fully exit
  const voltVis = useTransform(p, [0.9, 0.96], [0, 1]);
  const voltPointer = useTransform(p, (v) => (v > 0.95 ? "auto" : "none"));
  // CTA content pops in on an underdamped spring (overshoot) once the panel is
  // settled, rather than cross-fading with the scrub.
  const ctaTrigger = useTransform(p, (v): number => (v > 0.94 ? 1 : 0));
  const ctaSpring = useSpring(ctaTrigger, { stiffness: 260, damping: 20 });
  const ctaIn = ctaSpring;
  const ctaY = useTransform(ctaSpring, [0, 1], [48, 0]);
  const ctaScale = useTransform(ctaSpring, [0, 1], [0.9, 1]);

  const words = MANIFESTO.map((entry, index) => {
    const start = 0.33 + (index / MANIFESTO.length) * 0.15;
    const end = start + 0.15 / MANIFESTO.length;
    return { ...entry, range: [start, end] as [number, number] };
  });

  const heroShown = useTransform(heroExitOpacity, (v) =>
    v > 0.02 ? "visible" : "hidden",
  );
  const manifestoShown = useTransform(manifestoVis, (v) =>
    v > 0.02 ? "visible" : "hidden",
  );
  const goodsShown = useTransform(goodsVis, (v) =>
    v > 0.02 ? "visible" : "hidden",
  );
  const voltShown = useTransform(voltVis, (v) =>
    v > 0.02 ? "visible" : "hidden",
  );

  return (
    <section ref={ref} className="relative h-[900vh]">
      <div className="texture-dots sticky top-[3.75rem] h-[calc(100vh-3.75rem)] overflow-hidden bg-background">
        <motion.div
          style={{ scaleX: raw }}
          className="absolute top-0 right-0 left-0 z-50 h-[3px] origin-left bg-volt"
          aria-hidden
        />

        <motion.p
          aria-hidden
          style={{
            scale: ftScale,
            opacity: ftOpacity,
          }}
          className="text-outline-volt pointer-events-none absolute top-[4%] right-[-1%] z-0 font-display text-[clamp(10rem,20vw,19rem)] leading-none opacity-15 select-none"
        >
          <motion.span
            animate={{ y: [0, -14, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="block"
          >
            FT
          </motion.span>
        </motion.p>

        <motion.div
          style={{
            y: heroExitY,
            opacity: heroExitOpacity,
            visibility: heroShown,
            pointerEvents: heroPointer,
          }}
          className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-4 sm:px-6"
        >
          <h1 className="max-w-[12ch] font-display text-[clamp(3rem,11vw,10.5rem)] leading-[0.86] tracking-tight uppercase">
            {HEADLINE.map((line, index) => (
              <span
                key={line}
                className={cn("block", index === 1 && "text-volt")}
              >
                <SplitChars
                  text={line}
                  delay={0.3 + index * 0.16}
                  mx={mx}
                  my={my}
                />
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.0, ease: EASE }}
            className="mt-8 max-w-md text-base text-muted-foreground sm:text-lg"
          >
            Kaos, hoodie, dan aksesoris resmi FT UNESA. Dipesan online, diambil
            di counter atau diantar.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.2, ease: EASE }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <Link
              to="/katalog"
              search={{}}
              className="inline-flex items-center gap-2 bg-volt px-8 py-4 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5"
            >
              Lihat katalog
              <ArrowRight className="size-4" strokeWidth={2.5} />
            </Link>
            {showGuestLinks && (
              <Link
                to="/register"
                className="inline-flex items-center gap-2 border border-border px-8 py-4 text-sm font-bold tracking-widest text-foreground uppercase transition-colors hover:border-volt hover:text-volt"
              >
                Daftar akun
              </Link>
            )}
          </motion.div>
        </motion.div>

        <motion.div
          style={{
            opacity: manifestoVis,
            y: manifestoY,
            visibility: manifestoShown,
            pointerEvents: "none",
          }}
          className="absolute inset-0 z-20 flex items-center justify-center px-4 sm:px-6"
        >
          <p className="mx-auto max-w-5xl text-center font-display text-4xl leading-[1.05] tracking-wide uppercase sm:text-6xl md:text-7xl">
            {words.map((entry, index) => (
              <span key={index}>
                <ManifestoWord
                  progress={p}
                  range={entry.range}
                  volt={entry.volt}
                >
                  {entry.word}
                </ManifestoWord>
                {index < words.length - 1 ? " " : ""}
              </span>
            ))}
          </p>
        </motion.div>

        <motion.div
          style={{
            opacity: goodsVis,
            visibility: goodsShown,
            pointerEvents: goodsPointer,
          }}
          className="absolute inset-0 z-30"
        >
          <div className="flex h-full flex-col justify-center">
            <div className="pointer-events-none absolute top-0 right-0 left-0 z-40 flex items-center justify-between px-4 pt-6 sm:px-8">
              <p className="flex items-center gap-3 text-xs font-bold tracking-[0.3em] text-volt uppercase">
                Barang Terbaru
              </p>
              <p className="text-[10px] font-bold tracking-[0.3em] text-muted-foreground uppercase">
                Scroll untuk geser
              </p>
            </div>

            <motion.p
              aria-hidden
              style={{ x: ghostX, y: "-50%" }}
              className="text-outline pointer-events-none absolute top-1/2 left-[30%] font-display text-[clamp(12rem,30vw,26rem)] leading-none opacity-15 select-none"
            >
              FT
            </motion.p>

            <motion.div
              ref={stripRef}
              style={{ x: goodsX }}
              className="relative flex h-[72vh] border-y border-border"
            >
              <div className="w-[8vw] shrink-0" aria-hidden />
              {products.map((product, index) => (
                <ProductPanel
                  key={product.id}
                  product={product}
                  index={index}
                  total={products.length}
                  parallax={imgDrift}
                />
              ))}
              <div className="w-[8vw] shrink-0" aria-hidden />
            </motion.div>

            <div className="absolute right-0 bottom-8 left-0 mx-auto h-px w-[min(80vw,480px)] bg-border">
              <motion.div
                style={{ scaleX: hairline }}
                className="h-full origin-left bg-volt"
              />
            </div>
          </div>
        </motion.div>

        <motion.div
          style={{
            opacity: voltVis,
            visibility: voltShown,
            pointerEvents: voltPointer,
          }}
          className="absolute inset-0 z-40 bg-volt text-volt-foreground"
        >
          <div className="flex h-full flex-col items-center justify-center px-4 text-center sm:px-6">
            <motion.div style={{ opacity: ctaIn, y: ctaY, scale: ctaScale }}>
              <p className="text-xs font-bold tracking-[0.3em] uppercase">
                Jangan kehabisan
              </p>
              <p className="mt-4 font-display text-[clamp(2.75rem,9vw,8rem)] leading-[0.95] tracking-wide uppercase">
                Stok terbatas.
                <br />
                Siapa cepat, dia dapat.
              </p>
              <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
                <Link
                  to="/katalog"
                  search={{}}
                  className="inline-flex items-center gap-2 border-2 border-volt-foreground bg-volt-foreground px-8 py-4 text-sm font-bold tracking-widest text-volt uppercase transition-transform hover:-translate-y-0.5"
                >
                  Lihat katalog
                  <ArrowRight className="size-4" strokeWidth={2.5} />
                </Link>
                {showGuestLinks && (
                  <Link
                    to="/register"
                    className="border-2 border-volt-foreground px-8 py-4 text-sm font-bold tracking-widest uppercase transition-transform hover:-translate-y-0.5"
                  >
                    Daftar akun
                  </Link>
                )}
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
