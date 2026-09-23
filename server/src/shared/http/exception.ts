import { ErrorCode } from '@/shared/errors/error-code.js';
import type { ApiErrorDetailDto } from '@/shared/http/response.dto.js';
import { HttpException, HttpStatus } from '@nestjs/common';

export interface ApiExceptionPayload {
  code: ErrorCode;
  message: string;
  details?: ApiErrorDetailDto[];
}

export class ApiException extends HttpException {
  constructor(status: HttpStatus, payload: ApiExceptionPayload) {
    super(payload, status);
  }

  static badRequest(
    message: string,
    details?: ApiErrorDetailDto[],
  ): ApiException {
    return new ApiException(HttpStatus.BAD_REQUEST, {
      code: ErrorCode.BAD_REQUEST,
      message,
      details,
    });
  }

  static unauthorized(message = 'Authentication required'): ApiException {
    return new ApiException(HttpStatus.UNAUTHORIZED, {
      code: ErrorCode.UNAUTHORIZED,
      message,
    });
  }

  static forbidden(message = 'Insufficient permissions'): ApiException {
    return new ApiException(HttpStatus.FORBIDDEN, {
      code: ErrorCode.FORBIDDEN,
      message,
    });
  }

  static serviceUnavailable(message = 'Service unavailable'): ApiException {
    return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, {
      code: ErrorCode.SERVICE_UNAVAILABLE,
      message,
    });
  }

  static internal(message = 'Internal server error'): ApiException {
    return new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, {
      code: ErrorCode.INTERNAL_ERROR,
      message,
    });
  }

  static unprocessableEntity(message: string): ApiException {
    return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, {
      code: ErrorCode.VALIDATION_ERROR,
      message,
    });
  }

  static unsupportedMediaType(
    message = 'Unsupported media type',
  ): ApiException {
    return new ApiException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, {
      code: ErrorCode.UNSUPPORTED_MEDIA_TYPE,
      message,
    });
  }

  static notFound(message = 'Resource not found'): ApiException {
    return new ApiException(HttpStatus.NOT_FOUND, {
      code: ErrorCode.NOT_FOUND,
      message,
    });
  }

  static conflict(
    message: string,
    details?: ApiErrorDetailDto[],
  ): ApiException {
    return new ApiException(HttpStatus.CONFLICT, {
      code: ErrorCode.CONFLICT,
      message,
      details,
    });
  }
}
