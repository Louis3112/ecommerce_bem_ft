import type { ReactNode } from "react";
import { friendlyError } from "../../lib/errors";

export type SkeletonVariant =
  "cards" | "detail" | "lines" | "rows" | "table" | "list" | "form";

function Bone({ className }: { className: string }) {
  return <div className={`animate-pulse bg-muted ${className}`} />;
}

function Skeleton({ variant }: { variant: SkeletonVariant }) {
  if (variant === "cards") {
    return (
      <div
        className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4"
        aria-busy="true"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-3">
            <Bone className="aspect-[3/4]" />
            <Bone className="h-4 w-3/4" />
            <Bone className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div className="mt-10 grid gap-10 md:grid-cols-2" aria-busy="true">
        <Bone className="aspect-square" />
        <div className="flex flex-col gap-4">
          <Bone className="h-8 w-2/3" />
          <Bone className="h-4 w-1/3" />
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-5/6" />
          <Bone className="mt-4 h-12 w-40" />
        </div>
      </div>
    );
  }

  if (variant === "rows") {
    return (
      <div className="mt-10 flex flex-col gap-2" aria-busy="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 border border-border p-4"
          >
            <Bone className="h-4 w-1/4" />
            <Bone className="h-4 w-1/6" />
            <Bone className="ml-auto h-4 w-1/6" />
          </div>
        ))}
      </div>
    );
  }

  // Admin data table: header bar + striped rows with a badge-shaped column.
  if (variant === "table") {
    return (
      <div
        className="mt-6 overflow-x-auto border border-border bg-card"
        aria-busy="true"
      >
        <div className="min-w-[760px]">
          <div className="flex items-center gap-4 border-b border-border px-4 py-3.5">
            <Bone className="h-3 w-1/5" />
            <Bone className="h-3 w-1/6" />
            <Bone className="h-3 w-1/6" />
            <Bone className="h-3 w-1/6" />
            <Bone className="ml-auto h-3 w-1/6" />
          </div>
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0"
            >
              <Bone className="h-4 w-1/5" />
              <Bone className="h-4 w-1/6" />
              <Bone className="h-4 w-1/6" />
              <Bone className="h-5 w-20" />
              <Bone className="ml-auto h-4 w-1/6" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Admin master list: thumbnail + two-line label + right-aligned meta.
  if (variant === "list") {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 border border-border bg-card p-3"
          >
            <Bone className="h-12 w-12 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Bone className="h-4 w-1/2" />
              <Bone className="h-3 w-1/3" />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <Bone className="h-4 w-20" />
              <Bone className="h-5 w-16" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Admin detail/edit panel: section heading + label/input pairs.
  if (variant === "form") {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        {Array.from({ length: 3 }).map((_, section) => (
          <div
            key={section}
            className="flex flex-col gap-4 border border-border bg-card p-5"
          >
            <Bone className="h-5 w-1/4" />
            <div className="flex flex-col gap-1.5">
              <Bone className="h-3 w-20" />
              <Bone className="h-10 w-full" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Bone className="h-3 w-24" />
              <Bone className="h-10 w-full" />
            </div>
            <div className="flex gap-2">
              <Bone className="h-9 w-24" />
              <Bone className="h-9 w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-10 flex flex-col gap-3" aria-busy="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex gap-5 border border-border p-5">
          <Bone className="h-28 w-24" />
          <div className="flex flex-1 flex-col gap-3">
            <Bone className="h-5 w-1/2" />
            <Bone className="h-3 w-1/3" />
            <Bone className="mt-auto h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function QueryState({
  isLoading,
  isError,
  error,
  isEmpty,
  onRetry,
  emptyMessage,
  skeleton = "lines",
  children,
}: {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  isEmpty: boolean;
  onRetry: () => void;
  emptyMessage: string;
  skeleton?: SkeletonVariant;
  children: ReactNode;
}) {
  if (isLoading) {
    return <Skeleton variant={skeleton} />;
  }

  if (isError) {
    return (
      <div className="mt-10 border border-border bg-card p-8 text-center">
        <p className="font-display text-xl tracking-wide text-foreground uppercase">
          {friendlyError(error)}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Kalau masih gagal, coba muat ulang halamannya ya
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 bg-volt px-6 py-2.5 text-xs font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
        >
          Coba lagi
        </button>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="mt-10 border border-dashed border-border p-10 text-center">
        <p className="font-display text-xl tracking-wide text-muted-foreground uppercase">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
