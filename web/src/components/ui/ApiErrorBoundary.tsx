import { Component, type ReactNode } from "react";
import { ApiError } from "../../lib/api/client";

interface State {
  error: unknown;
}

export class ApiErrorBoundary extends Component<
  { children: ReactNode },
  State
> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    const error = this.state.error;

    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-zinc-600">
          {error instanceof ApiError
            ? error.message
            : "An unexpected error occurred."}
        </p>
        {error instanceof ApiError && (
          <p className="mt-1 font-mono text-xs text-zinc-500">
            requestId: {error.requestId}
          </p>
        )}
        <button
          type="button"
          onClick={() => this.setState({ error: null })}
          className="mt-4 rounded-md border border-zinc-300 px-3 py-1 text-sm"
        >
          Try again
        </button>
      </div>
    );
  }
}
