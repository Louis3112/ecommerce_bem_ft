import { AnimatePresence, motion } from "framer-motion";
import { Check, TriangleAlert, X } from "lucide-react";
import { create } from "zustand";

export interface Toast {
  id: number;
  kind: "success" | "error";
  message: string;
  requestId?: string;
}

interface ToastState {
  toasts: Toast[];
  push: (toast: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

const AUTO_DISMISS_MS = 4500;
const MAX_TOASTS = 4;

export const useToasts = create<ToastState>()((set, get) => ({
  toasts: [],
  push: (toast) => {
    const id = nextId++;
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id }].slice(-MAX_TOASTS),
    }));
    window.setTimeout(() => get().dismiss(id), AUTO_DISMISS_MS);
  },
  dismiss: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

export function Toasts() {
  const { toasts, dismiss } = useToasts();

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-2">
      <AnimatePresence>
        {toasts.map((toast) => {
          const success = toast.kind === "success";
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 32 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              role="status"
              className="pointer-events-auto flex items-start gap-3 border border-border bg-card px-4 py-3 shadow-2xl"
            >
              <span
                className={`mt-0.5 shrink-0 ${success ? "text-volt" : "text-danger"}`}
              >
                {success ? (
                  <Check className="size-4" strokeWidth={2.5} />
                ) : (
                  <TriangleAlert className="size-4" strokeWidth={2.5} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-foreground">
                  {toast.message}
                </p>
                {toast.requestId && (
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    Kode: {toast.requestId}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Tutup notifikasi"
                className="shrink-0 p-0.5 text-muted-foreground transition-colors hover:text-volt"
              >
                <X className="size-4" strokeWidth={2.5} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
