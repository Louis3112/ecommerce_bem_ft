import { trace } from '@opentelemetry/api';
import type {
  CallHandler,
  ExecutionContext,
  NestInterceptor,
} from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { tap, type Observable } from 'rxjs';
import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import type { RequestWithId } from '@/shared/http/request-id.middleware.js';

export const TRACE_BUSINESS_ATTRS = [
  'app.controller',
  'app.handler',
  'app.user.id',
  'app.user.role',
  'app.order.id',
  'app.order.number',
] as const;

@Injectable()
export class TracingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const span = trace.getActiveSpan();

    if (!span) {
      return next.handle();
    }

    const controller = context.getClass().name;
    const handler = context.getHandler().name;
    span.setAttribute('app.controller', controller);
    span.setAttribute('app.handler', handler);
    span.updateName(`${controller}.${handler}`);

    const request = context
      .switchToHttp()
      .getRequest<RequestWithId & { user?: AuthenticatedUser }>();

    if (request.user) {
      span.setAttribute('app.user.id', request.user.id);
      span.setAttribute('app.user.role', request.user.role);
    }

    return next.handle().pipe(
      tap({
        next: (payload) => {
          const order = extractOrder(payload);

          if (order) {
            if (order.id) {
              span.setAttribute('app.order.id', order.id);
            }

            if (order.number) {
              span.setAttribute('app.order.number', order.number);
            }
          }
        },
        error: (error: unknown) => {
          if (error instanceof Error) {
            span.recordException(error);
          }
        },
      }),
    );
  }
}

function extractOrder(payload: unknown): {
  id?: string;
  number?: string;
} | null {
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }

  const candidate = payload as {
    data?: unknown;
    id?: unknown;
    orderNumber?: unknown;
    number?: unknown;
  };
  const data =
    typeof candidate.data === 'object' && candidate.data !== null
      ? (candidate.data as { id?: unknown; orderNumber?: unknown })
      : candidate;

  if (typeof data.id === 'string' || typeof data.orderNumber === 'string') {
    return {
      id: typeof data.id === 'string' ? data.id : undefined,
      number:
        typeof data.orderNumber === 'string' ? data.orderNumber : undefined,
    };
  }

  return null;
}
