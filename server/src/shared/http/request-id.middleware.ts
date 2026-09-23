import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { traceRequestId } from '@/platform/logging/tracing.js';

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
  // No-op when tracing is off: getActiveSpan returns undefined and the
  // optional chain stops there, so prod pays one function call per request.
  traceRequestId(requestId);
  next();
}
