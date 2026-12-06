import { AnimatePresence, motion } from "framer-motion";
import { TriangleAlert, X } from "lucide-react";
import { useEffect } from "react";
import { cn } from "../../lib/utils";
import { Button } from "./button";
import { useConfirmStore } from "./confirm";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ConfirmDialog() {
  const current = useConfirmStore((state) => state.current);
  const settle = useConfirmStore((state) => state.settle);

  useEffect(() => {
    if (!current) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        settle(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = previousOverflow;
    };
  }, [current, settle]);

  const isDanger = (current?.tone ?? "danger") === "danger";

  return (
    <AnimatePresence>
      {current && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
          <motion.button
            type="button"
            aria-label="Tutup konfirmasi"
            onClick={() => settle(false)}
            className="absolute inset-0 cursor-default bg-black/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-label={current.title}
            className="relative flex w-full max-w-md flex-col border border-border bg-card shadow-2xl"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
              <div className="flex min-w-0 items-start gap-3">
                {isDanger && (
                  <TriangleAlert
                    className="mt-1 size-4 shrink-0 text-danger"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                )}
                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-[11px] font-bold tracking-[0.25em] uppercase",
                      isDanger ? "text-danger" : "text-volt",
                    )}
                  >
                    {current.eyebrow ?? "Konfirmasi"}
                  </p>
                  <h2 className="mt-1 font-display text-xl tracking-wide uppercase">
                    {current.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => settle(false)}
                aria-label="Tutup"
                className="border border-border p-1.5 text-muted-foreground transition-colors hover:border-volt hover:text-volt"
              >
                <X className="size-4" strokeWidth={2.5} />
              </button>
            </div>
            <div className="px-5 py-5">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {current.message}
              </p>
              <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => settle(false)}
                  className="rounded-none text-xs font-bold tracking-widest uppercase"
                >
                  {current.cancelLabel ?? "Batal"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => settle(true)}
                  className={cn(
                    "rounded-none text-xs font-bold tracking-widest uppercase",
                    isDanger
                      ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      : "bg-volt text-volt-foreground hover:bg-volt/90",
                  )}
                >
                  {current.confirmLabel ?? "Lanjutkan"}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
