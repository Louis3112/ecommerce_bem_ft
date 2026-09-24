import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { SpanStatusCode, trace } from '@opentelemetry/api';
import { inspect } from 'node:util';
import type { Response } from 'express';
import type {
  ApiErrorDetailDto,
  ApiErrorDto,
  ApiErrorResponseDto,
} from '@/shared/http/response.dto.js';
import {
  ErrorCode,
  errorCodeForStatus,
  isErrorCode,
} from '@/shared/errors/error-code.js';
import type { RequestWithId } from '@/shared/http/request-id.middleware.js';

interface NormalizedError {
  status: number;
  code: ErrorCode;
  message: string;
  details?: ApiErrorDetailDto[];
}

const INTERNAL_ERROR_MESSAGE = 'Internal server error';
const DEFAULT_ERROR_MESSAGE = 'Request failed';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<RequestWithId>();
    const error = normalizeException(exception);
    recordSpanException(exception, error);

    if (
      error.status >= HttpStatus.INTERNAL_SERVER_ERROR ||
      response.headersSent
    ) {
      const alreadySent = response.headersSent
        ? ' after the response was already sent'
        : '';

      this.logger.error(
        `${request.method} ${request.url} responded ${error.status}${alreadySent}`,
        describeException(exception),
      );
    }

    if (response.headersSent) {
      response.end();
      return;
    }

    const body: ApiErrorDto = {
      code: error.code,
      message: error.message,
      requestId: request.requestId,
      timestamp: new Date().toISOString(),
    };

    if (error.details !== undefined) {
      body.details = error.details;
    }

    const envelope: ApiErrorResponseDto = { error: body };
    response.status(error.status).json(envelope);
  }
}

function recordSpanException(exception: unknown, error: NormalizedError): void {
  const span = trace.getActiveSpan();

  if (!span) {
    return;
  }

  span.setAttribute('app.error.code', error.code);
  span.setAttribute('app.error.status', error.status);

  if (exception instanceof Error) {
    span.recordException(exception);
    span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
  } else {
    span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
    span.addEvent('exception', { 'exception.message': inspect(exception) });
  }
}

function describeException(exception: unknown): string {
  if (exception instanceof Error) {
    return exception.stack ?? exception.message;
  }

  return inspect(exception, { depth: 3 });
}

function normalizeException(exception: unknown): NormalizedError {
  if (!(exception instanceof HttpException)) {
    const httpShaped = toHttpShapedError(exception);

    if (httpShaped !== undefined) {
      return {
        status: httpShaped.status,
        code: errorCodeForStatus(httpShaped.status),
        message: httpShaped.message,
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: INTERNAL_ERROR_MESSAGE,
    };
  }

  const status = exception.getStatus();

  if (status < 400 || status >= 600) {
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: INTERNAL_ERROR_MESSAGE,
    };
  }

  const payload = exception.getResponse();

  if (typeof payload === 'string') {
    return { status, code: errorCodeForStatus(status), message: payload };
  }

  const { code, message, details } = payload as Record<string, unknown>;

  return {
    status,
    code: isErrorCode(code) ? code : errorCodeForStatus(status),
    message: toErrorMessage(message),
    details: toErrorDetails(details) ?? detailsFromMessages(message),
  };
}

function toHttpShapedError(
  exception: unknown,
): { status: number; message: string } | undefined {
  if (typeof exception !== 'object' || exception === null) {
    return undefined;
  }

  const candidate = exception as {
    expose?: unknown;
    status?: unknown;
    statusCode?: unknown;
    message?: unknown;
  };
  const statusCode =
    typeof candidate.statusCode === 'number' &&
    Number.isInteger(candidate.statusCode)
      ? candidate.statusCode
      : undefined;

  if (statusCode === undefined || statusCode < 400 || statusCode >= 600) {
    return undefined;
  }

  const isHttpErrorsError =
    exception instanceof Error &&
    typeof candidate.expose === 'boolean' &&
    candidate.status === candidate.statusCode;

  const isHttpErrorShapedValue =
    !(exception instanceof Error) &&
    typeof candidate.message === 'string' &&
    candidate.message !== '';

  if (!isHttpErrorsError && !isHttpErrorShapedValue) {
    return undefined;
  }

  const text =
    typeof candidate.message === 'string' && candidate.message !== ''
      ? candidate.message
      : DEFAULT_ERROR_MESSAGE;
  const isClientError = statusCode < HttpStatus.INTERNAL_SERVER_ERROR;

  if (isHttpErrorsError) {
    if (candidate.expose === true && isClientError) {
      return { status: statusCode, message: text };
    }

    return {
      status: statusCode,
      message: isClientError ? DEFAULT_ERROR_MESSAGE : INTERNAL_ERROR_MESSAGE,
    };
  }

  return {
    status: statusCode,
    message: isClientError ? text : INTERNAL_ERROR_MESSAGE,
  };
}

function toErrorMessage(message: unknown): string {
  if (typeof message === 'string' && message.trim() !== '') {
    return message;
  }

  const parts = toStringArray(message);

  return parts.length > 0 ? parts.join('; ') : DEFAULT_ERROR_MESSAGE;
}

function detailsFromMessages(
  message: unknown,
): ApiErrorDetailDto[] | undefined {
  if (!Array.isArray(message)) {
    return undefined;
  }

  const parts = toStringArray(message);

  if (parts.length === 0) {
    return undefined;
  }

  return parts.map((part) => ({
    field: part.split(' ')[0] ?? '_',
    message: part,
  }));
}

function toErrorDetails(details: unknown): ApiErrorDetailDto[] | undefined {
  if (!Array.isArray(details)) {
    return undefined;
  }

  const items = details.filter(isErrorDetail);

  return items.length > 0 ? items : undefined;
}

function isErrorDetail(value: unknown): value is ApiErrorDetailDto {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Partial<ApiErrorDetailDto>;

  return (
    typeof candidate.field === 'string' && typeof candidate.message === 'string'
  );
}

function toStringArray(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.trim() === '' ? [] : [value];
  }

  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (item): item is string => typeof item === 'string' && item.trim() !== '',
  );
}
