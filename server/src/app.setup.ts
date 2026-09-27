import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import { AllExceptionsFilter } from '@/shared/http/all-exceptions.filter.js';
import { BodyLoggingInterceptor } from '@/shared/http/body-logging.interceptor.js';
import { requestLoggerMiddleware } from '@/shared/http/request-logger.middleware.js';
import {
  requestIdMiddleware,
  REQUEST_ID_HEADER,
} from '@/shared/http/request-id.middleware.js';
import { ResponseInterceptor } from '@/shared/http/response.interceptor.js';
import { TracingInterceptor } from '@/shared/http/tracing.interceptor.js';
import { createValidationPipe } from '@/shared/http/validation-pipe.factory.js';

export function configureApp(app: INestApplication): void {
  const rawOrigins = app.get(ConfigService).get<string>('CORS_ORIGINS') ?? '';
  const allowAll = rawOrigins.trim() === '*';
  const corsOrigins = allowAll ? [] : parseOrigins(rawOrigins);

  if (allowAll) {
    // Reflect the requester: any local port or LAN device works in dev without
    // maintaining an allowlist. Safe because auth is a bearer JWT (no cookies),
    // so the wildcard+credentials browser rejection never applies.
    app.enableCors({
      origin: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'content-type',
        'authorization',
        REQUEST_ID_HEADER,
        'idempotency-key',
      ],
      exposedHeaders: [REQUEST_ID_HEADER],
    });
  } else if (corsOrigins.length > 0) {
    app.enableCors({
      origin: corsOrigins,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'content-type',
        'authorization',
        REQUEST_ID_HEADER,
        'idempotency-key',
      ],
      exposedHeaders: [REQUEST_ID_HEADER],
    });
  }

  serveUploadedFiles(app);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(compression({ threshold: 1024 }));
  app.use(requestIdMiddleware);
  app.use(requestLoggerMiddleware);
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalInterceptors(
    new TracingInterceptor(),
    new ResponseInterceptor(),
    new BodyLoggingInterceptor(),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
}

function parseOrigins(value: string): string[] {
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
}

function serveUploadedFiles(app: INestApplication): void {
  const config = app.get(ConfigService);

  if ((config.get<string>('STORAGE_DRIVER') ?? 'local') !== 'local') {
    return;
  }

  const directory = resolve(
    config.get<string>('STORAGE_LOCAL_DIR') ?? './uploads',
  );

  mkdirSync(directory, { recursive: true });

  app.use(
    '/uploads',
    express.static(directory, { index: false, maxAge: '1h' }),
  );
}
