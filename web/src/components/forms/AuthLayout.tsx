import type { ReactNode } from "react";
import { motion } from "framer-motion";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const authInputClass =
  "w-full border border-input bg-card px-4 py-2.5 text-sm text-card-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

export function AuthLayout({
  eyebrow,
  title,
  word,
  wordAccent,
  children,
}: {
  eyebrow: string;
  title: string;
  word: string;
  wordAccent: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100svh-3.75rem)] md:grid-cols-2">
      <div className="texture-dots relative hidden overflow-hidden border-r border-border md:block">
        <p
          aria-hidden
          className="text-outline absolute top-1/2 left-1/2 w-full -translate-x-1/2 -translate-y-1/2 text-center font-display text-[clamp(4rem,10vw,9rem)] leading-[0.9] uppercase opacity-30 select-none"
        >
          {word}
          <br />
          <span className="text-outline-volt">{wordAccent}</span>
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
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-4xl tracking-wide uppercase">
            {title}
          </h1>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}
