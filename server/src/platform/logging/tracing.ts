import { trace } from '@opentelemetry/api';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { PgInstrumentation } from '@opentelemetry/instrumentation-pg';
import { NodeSDK } from '@opentelemetry/sdk-node';

/**
 * Starts OpenTelemetry tracing when OTEL_ENABLED is exactly 'true'.
 * Anything else means this function returns without importing anything
 * beyond the static heads above: no span processor, no exporter, no patched
 * modules, zero overhead in prod.
 *
 * Spans carry requestId as an attribute (see request-id middleware), so a
 * trace in OpenObserve links both ways: requestId finds the trace, the trace
 * finds the logs. Reference: https://opentelemetry.io/docs/languages/js/getting-started/nodejs/
 */
export function startTracing(): void {
  if (process.env.OTEL_ENABLED !== 'true') {
    return;
  }

  const exporter = new OTLPTraceExporter({
    url:
      process.env.OTEL_EXPORTER_OTLP_ENDPOINT ??
      'http://localhost:4318/v1/traces',
    headers: otlpHeadersFromEnv(),
  });

  const sdk = new NodeSDK({
    serviceName: 'ft-unesa-store',
    traceExporter: exporter,
    instrumentations: [
      new HttpInstrumentation(),
      new ExpressInstrumentation(),
      new PgInstrumentation(),
    ],
  });

  sdk.start();

  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => {
      sdk
        .shutdown()
        .catch(() => undefined)
        .finally(() => process.kill(process.pid, signal));
    });
  }
}

function otlpHeadersFromEnv(): Record<string, string> | undefined {
  const raw = process.env.OTEL_EXPORTER_OTLP_HEADERS;
  if (!raw) {
    return undefined;
  }
  const headers: Record<string, string> = {};
  for (const pair of raw.split(',')) {
    const index = pair.indexOf('=');
    if (index > 0) {
      headers[pair.slice(0, index).trim()] = pair.slice(index + 1).trim();
    }
  }
  return headers;
}

export function traceRequestId(requestId: string): void {
  trace.getActiveSpan()?.setAttribute('requestId', requestId);
}
