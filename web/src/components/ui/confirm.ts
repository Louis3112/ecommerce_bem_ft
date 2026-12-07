import { create } from "zustand";

export type ConfirmTone = "danger" | "volt";

export interface ConfirmOptions {
  eyebrow?: string;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (accepted: boolean) => void;
}

interface ConfirmState {
  current: PendingConfirm | null;
  open: (options: ConfirmOptions) => Promise<boolean>;
  settle: (accepted: boolean) => void;
}

export const useConfirmStore = create<ConfirmState>()((set, get) => ({
  current: null,
  open: (options) =>
    new Promise<boolean>((resolve) => {
      const previous = get().current;
      if (previous) {
        previous.resolve(false);
      }
      set({ current: { ...options, resolve } });
    }),
  settle: (accepted) => {
    const active = get().current;
    if (!active) return;
    set({ current: null });
    active.resolve(accepted);
  },
}));

/** Opens the in-app confirmation modal and resolves true when confirmed. */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return useConfirmStore.getState().open(options);
}
