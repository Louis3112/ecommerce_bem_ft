import { Injectable, Logger } from '@nestjs/common';
import type {
  CallHandler,
  ExecutionContext,
  NestInterceptor,
} from '@nestjs/common';
import { tap, type Observable } from 'rxjs';
import { formatBody, isBodyLogEnabled, redactBody } from './redact.js';
import type { RequestWithId } from './request-id.middleware.js';

/**
 * Debug-gated response payloads. Request bodies ride the access log in
 * request-logger.middleware; this covers the way back, which middleware
 * cannot see. Dead silent unless HTTP_BODY_LOG=true: payloads stay out of
 * production logs by default, and everything passes through the redactor
 * before it is written.
 */
@Injectable()
export class BodyLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (!isBodyLogEnabled()) {
      return next.handle();
    }

    const request = context
      .switchToHttp()
      .getRequest<RequestWithId & { method?: string; url?: string }>();

    return next.handle().pipe(
      tap({
        next: (payload: unknown) => {
          if (
            payload === undefined ||
            payload === null ||
            (typeof payload === 'object' && Object.keys(payload).length === 0)
          ) {
            return;
          }
          this.logger.debug(
            `${request.method ?? '?'} ${request.url ?? '?'} payload=${formatBody(redactBody(payload))} requestId=${request.requestId}`,
          );
        },
      }),
    );
  }
}
