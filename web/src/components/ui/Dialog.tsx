import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { cn } from "../../lib/utils";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SIZE_CLASS = {
  sm: "max-w-md",
  md: "max-w-2xl",
  xl: "max-w-4xl",
} as const;

export function Dialog({
  open,
  onClose,
  eyebrow,
  title,
  size = "md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  eyebrow: string;
  title: string;
  size?: keyof typeof SIZE_CLASS;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center p-4 sm:items-center">
          <motion.button
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-black/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cn(
              "relative flex max-h-[90svh] w-full flex-col border border-border bg-card shadow-2xl",
              SIZE_CLASS[size],
            )}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-[0.25em] text-volt uppercase">
                  {eyebrow}
                </p>
                <h2 className="mt-1 truncate font-display text-xl tracking-wide uppercase sm:text-2xl">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="border border-border p-2 text-muted-foreground transition-colors hover:border-volt hover:text-volt"
              >
                <X className="size-4" strokeWidth={2.5} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
