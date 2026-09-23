import { logs } from '@opentelemetry/api-logs';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import {
  LoggerProvider,
  SimpleLogRecordProcessor,
} from '@opentelemetry/sdk-logs';
import { NodeSDK } from '@opentelemetry/sdk-node';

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

// Preloaded with `bun --preload` (see package.json observe scripts), so the
// SDK patches express/http/pg BEFORE any of them are imported. Importing
// tracing.js from main.ts is too late: the modules are already loaded and
// the hooks never attach. Reference: https://github.com/oven-sh/bun/issues/3775
const otlpHeaders = otlpHeadersFromEnv();

const logExporter = new OTLPLogExporter({
  url:
    process.env.OTEL_EXPORTER_OTLP_LOGS_ENDPOINT ??
    'http://localhost:4318/v1/logs',
  headers: otlpHeaders,
});
const loggerProvider = new LoggerProvider({
  processors: [new SimpleLogRecordProcessor({ exporter: logExporter })],
});

logs.setGlobalLoggerProvider(loggerProvider);

const sdk = new NodeSDK({
  serviceName: 'ft-unesa-store',
  traceExporter: new OTLPTraceExporter({
    url:
      process.env.OTEL_EXPORTER_OTLP_ENDPOINT ??
      'http://localhost:4318/v1/traces',
    headers: otlpHeaders,
  }),
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();
