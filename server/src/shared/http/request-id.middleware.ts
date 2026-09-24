import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { traceRequestId } from '@/platform/logging/tracing.js';
import { runWithRequestId } from '@/shared/http/request-store.js';

export const REQUEST_ID_HEADER = 'x-request-id';

export interface RequestWithId extends Request {
  requestId: string;
}

export function requestIdMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const header = request.headers[REQUEST_ID_HEADER];
  const incoming = Array.isArray(header) ? header[0] : header;
  const requestId =
    incoming === undefined || incoming.trim() === ''
      ? randomUUID()
      : incoming.trim();

  (request as RequestWithId).requestId = requestId;
  response.setHeader(REQUEST_ID_HEADER, requestId);
  runWithRequestId(requestId, () => {
    traceRequestId(requestId);
    next();
  });
}
