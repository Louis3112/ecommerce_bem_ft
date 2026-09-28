import { Component, type ReactNode } from "react";
import { ApiError } from "../../lib/api/client";
import { friendlyError } from "../../lib/errors";
import { PageContainer } from "./PageContainer";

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
      <PageContainer width="narrow">
        <div className="py-8 text-center">
          <h1 className="font-display text-3xl tracking-wide uppercase">
            Ada yang tidak beres
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {friendlyError(error)}
          </p>
          {error instanceof ApiError && error.requestId && (
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              Kode: {error.requestId}
            </p>
          )}
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="mt-6 border border-border bg-volt px-6 py-2.5 text-xs font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            Coba lagi
          </button>
        </div>
      </PageContainer>
    );
  }
}
