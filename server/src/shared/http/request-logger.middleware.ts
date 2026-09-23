import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import type { RequestWithId } from './request-id.middleware.js';

const logger = new Logger('HTTP');

const IGNORED_PATHS = ['/health', '/health/ready'];

export function requestLoggerMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  if (IGNORED_PATHS.includes(request.path)) {
    next();
    return;
  }

  const startedAt = process.hrtime.bigint();

  response.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const line = `${request.method} ${request.originalUrl} responded ${response.statusCode} in ${durationMs.toFixed(1)}ms`;
    const requestId = (request as RequestWithId).requestId;

    if (response.statusCode >= 500) {
      logger.warn(`${line} requestId=${requestId}`);
      return;
    }

    logger.log(`${line} requestId=${requestId}`);
  });

  next();
}
