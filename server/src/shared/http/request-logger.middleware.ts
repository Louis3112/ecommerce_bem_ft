import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import {
  formatBody,
  isBodyLogEnabled,
  isLoggableContentType,
  redactBody,
} from './redact.js';
import type { RequestWithId } from './request-id.middleware.js';

const logger = new Logger('HTTP');

const IGNORED_PATHS = ['/health', '/health/ready'];

interface RequestWithUser extends RequestWithId {
  user?: AuthenticatedUser;
}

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
  const withUser = request as RequestWithUser;
  const loggedBody =
    isBodyLogEnabled() &&
    isLoggableContentType(request.headers['content-type']) &&
    withUser.body !== undefined &&
    withUser.body !== null &&
    typeof withUser.body === 'object' &&
    Object.keys(withUser.body).length > 0
      ? ` body=${formatBody(redactBody(withUser.body))}`
      : '';

  response.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const userId = withUser.user ? ` userId=${withUser.user.id}` : '';
    const line = `${request.method} ${request.originalUrl} responded ${response.statusCode} in ${durationMs.toFixed(1)}ms`;
    const requestId = (request as RequestWithId).requestId;

    if (response.statusCode >= 500) {
      logger.warn(`${line}${userId}${loggedBody} requestId=${requestId}`);
      return;
    }

    logger.log(`${line}${userId}${loggedBody} requestId=${requestId}`);
  });

  next();
}
