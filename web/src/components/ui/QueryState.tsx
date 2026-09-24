import type { ReactNode } from "react";
import { ApiError } from "../../lib/api/client";

export function QueryState({
  isLoading,
  isError,
  error,
  isEmpty,
  onRetry,
  emptyMessage,
  children,
}: {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  isEmpty: boolean;
  onRetry: () => void;
  emptyMessage: string;
  children: ReactNode;
}) {
  if (isLoading) {
    return <p className="mt-6 text-sm text-zinc-600">Loading…</p>;
  }

  if (isError) {
    return (
      <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-4">
        <p className="text-sm font-medium text-red-800">
          {error instanceof ApiError ? error.message : "Something went wrong."}
        </p>
        {error instanceof ApiError && (
          <p className="mt-1 font-mono text-xs text-red-600">
            requestId: {error.requestId}
          </p>
        )}
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-md border border-red-300 px-3 py-1 text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  if (isEmpty) {
    return <p className="mt-6 text-sm text-zinc-600">{emptyMessage}</p>;
  }

  return <>{children}</>;
}
