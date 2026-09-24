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

export const useToasts = create<ToastState>()((set) => ({
  toasts: [],
  push: (toast) =>
    set((state) => ({ toasts: [...state.toasts, { ...toast, id: nextId++ }] })),
  dismiss: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

export function Toasts() {
  const { toasts, dismiss } = useToasts();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-md border px-3 py-2 text-sm shadow ${
            toast.kind === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-green-200 bg-green-50 text-green-800"
          }`}
        >
          <p>{toast.message}</p>
          {toast.requestId && (
            <p className="mt-1 font-mono text-xs opacity-70">
              requestId: {toast.requestId}
            </p>
          )}
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            className="mt-1 text-xs underline"
          >
            Dismiss
          </button>
        </div>
      ))}
    </div>
  );
}
