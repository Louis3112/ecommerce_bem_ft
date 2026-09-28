import type { ReactNode } from "react";

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
        {label}
      </span>
      {children}
      {error && (
        <span className="mt-1.5 block text-sm text-danger">{error}</span>
      )}
    </label>
  );
}
