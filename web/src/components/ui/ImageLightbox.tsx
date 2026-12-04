import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ImageLightbox({
  open,
  src,
  alt,
  caption,
  onClose,
}: {
  open: boolean;
  src: string;
  alt: string;
  caption?: string;
  onClose: () => void;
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

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={caption ?? alt}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
        >
          <motion.button
            type="button"
            aria-label="Tutup tampilan layar penuh"
            onClick={onClose}
            className="absolute inset-0 cursor-zoom-out bg-black/85 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
          />
          <motion.button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="fixed top-4 right-4 z-10 inline-flex items-center gap-2 border border-border bg-background/90 px-3 py-2 text-xs font-bold tracking-widest text-foreground uppercase transition-colors hover:border-volt hover:text-volt sm:top-6 sm:right-6"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            <X className="size-4" strokeWidth={2.5} aria-hidden />
            Tutup
          </motion.button>
          <motion.div
            className="relative z-10 flex max-h-[90svh] max-w-[92vw] flex-col items-center gap-3"
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            <div className="border border-border bg-white p-4 shadow-2xl sm:p-6">
              <img
                src={src}
                alt={alt}
                className="max-h-[78svh] max-w-[84vw] object-contain select-none"
              />
            </div>
            {caption && (
              <p className="text-center text-xs font-bold tracking-[0.2em] text-foreground/80 uppercase">
                {caption}
              </p>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
