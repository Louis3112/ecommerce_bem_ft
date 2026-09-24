import type { LoggerService } from '@nestjs/common';
import { SpanStatusCode, trace } from '@opentelemetry/api';
import { logs, SeverityNumber } from '@opentelemetry/api-logs';
import { currentRequestId } from '@/shared/http/request-store.js';

function severityFor(level: string): SeverityNumber {
  switch (level) {
    case 'error':
      return SeverityNumber.ERROR;
    case 'warn':
      return SeverityNumber.WARN;
    case 'debug':
      return SeverityNumber.DEBUG;
    case 'verbose':
      return SeverityNumber.TRACE;
    default:
      return SeverityNumber.INFO;
  }
}

/**
 * JSON lines in production, pretty text locally. One field set always:
 * timestamp, level, context, message. Thrown errors append stack. Deployed
 * logs are greppable and shippable; local logs stay readable.
 *
 * When OTEL_ENABLED is true, every line is also emitted as an OTLP log
 * record carrying the active trace + span ids, so OpenObserve links logs
 * to the trace that produced them. Off means stdout only, zero overhead.
 */
export class JsonLogger implements LoggerService {
  private readonly pretty: boolean;

  constructor() {
    this.pretty = process.env.NODE_ENV !== 'production';
  }

  log(message: unknown, context?: string): void {
    this.write('log', message, context);
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    const [stack, context] = this.splitParams(optionalParams);
    this.write('error', message, context, stack);
  }

  warn(message: unknown, context?: string): void {
    this.write('warn', message, context);
  }

  debug(message: unknown, context?: string): void {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context?: string): void {
    this.write('verbose', message, context);
  }

  private splitParams(params: unknown[]): [stack?: string, context?: string] {
    const [first, second] = params;

    if (typeof first === 'string' && typeof second === 'string') {
      return [first, second];
    }

    if (typeof first === 'string') {
      return [undefined, first];
    }

    return [undefined, undefined];
  }

  private write(
    level: string,
    message: unknown,
    context?: string,
    stack?: string,
  ): void {
    const text =
      typeof message === 'string' ? message : JSON.stringify(message);

    this.emitOtlp(level, text, context, stack);

    if (this.pretty) {
      const line = `${context ?? 'App'} ${text}${stack ? `\n${stack}` : ''}`;
      process.stdout.write(`${line}\n`);
      return;
    }

    process.stdout.write(
      `${JSON.stringify({
        timestamp: new Date().toISOString(),
        level,
        context: context ?? 'App',
        message: text,
        ...(stack ? { stack } : {}),
      })}\n`,
    );
  }

  private emitOtlp(
    level: string,
    text: string,
    context?: string,
    stack?: string,
  ): void {
    if (process.env.OTEL_ENABLED !== 'true') {
      return;
    }

    const span = trace.getActiveSpan();

    if (!span) {
      return;
    }

    span.setAttribute('log.level', level);
    span.setAttribute('log.context', context ?? 'App');
    span.setAttribute('log.message', text.slice(0, 2000));

    if (stack) {
      span.setAttribute('log.stack', stack.slice(0, 4000));
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: text.slice(0, 500),
      });
    }

    logs.getLogger('ft-unesa-store').emit({
      severityNumber: severityFor(level),
      body: text,
      attributes: {
        level,
        context: context ?? 'App',
        ...(currentRequestId()
          ? { requestId: currentRequestId() as string }
          : {}),
        ...(stack ? { stack: stack.slice(0, 4000) } : {}),
      },
    });
  }
}
