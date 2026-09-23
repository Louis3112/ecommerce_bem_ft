import type { Type } from '@nestjs/common';
import { applyDecorators, HttpStatus } from '@nestjs/common';
import type { ApiResponseOptions } from '@nestjs/swagger';
import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger';
import {
  ApiErrorResponseDto,
  ApiResponseDto,
  PaginatedResponseDto,
  ResponseMetaDto,
} from '@/shared/http/response.dto.js';
import { PaginationMetaDto } from '@/shared/pagination/pagination.dto.js';

type ResponseSchema = Extract<
  ApiResponseOptions,
  { schema: unknown }
>['schema'];

interface ApiModelResponseOptions {
  status?: HttpStatus;
  description?: string;
}

interface ApiDataResponseOptions extends ApiModelResponseOptions {
  isArray?: boolean;
}

/**
 * Documents a single resource response. The model is the bare resource DTO,
 * the envelope is added here so a controller never has to declare it twice.
 */
export function ApiDataResponse(
  model: Type<unknown>,
  options: ApiDataResponseOptions = {},
) {
  const {
    status = HttpStatus.OK,
    description = 'Request succeeded',
    isArray = false,
  } = options;

  return applyEnvelope(ApiResponseDto, [model], status, description, {
    data: isArray
      ? { type: 'array', items: { $ref: getSchemaPath(model) } }
      : { $ref: getSchemaPath(model) },
  });
}

export function ApiPaginatedResponse(
  model: Type<unknown>,
  options: ApiModelResponseOptions = {},
) {
  const { status = HttpStatus.OK, description = 'Request succeeded' } = options;

  return applyEnvelope(
    PaginatedResponseDto,
    [ResponseMetaDto, PaginationMetaDto, model],
    status,
    description,
    { data: { type: 'array', items: { $ref: getSchemaPath(model) } } },
  );
}

/**
 * Documents the failures every endpoint can return, so per endpoint decorators
 * only have to cover the interesting ones. Pass extras for responses only
 * some routes produce: checkout 503s when paused or the gateway is down,
 * uploads 413/415 on size and type limits.
 */
export function ApiStandardErrors(
  extras: HttpStatus[] = [],
): ReturnType<typeof applyDecorators> {
  const descriptions: Partial<Record<HttpStatus, string>> = {
    [HttpStatus.BAD_REQUEST]: 'Malformed request',
    [HttpStatus.UNAUTHORIZED]: 'Missing or invalid credentials',
    [HttpStatus.FORBIDDEN]: 'Authenticated but not allowed',
    [HttpStatus.NOT_FOUND]: 'Resource does not exist',
    [HttpStatus.CONFLICT]: 'Request conflicts with the current state',
    [HttpStatus.PAYLOAD_TOO_LARGE]: 'Body exceeds the size limit',
    [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'File type not accepted',
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'Request validation failed',
    [HttpStatus.SERVICE_UNAVAILABLE]: 'Paused or dependency unreachable',
    [HttpStatus.INTERNAL_SERVER_ERROR]: 'Unexpected server error',
  };
  const standardErrors: HttpStatus[] = [
    HttpStatus.BAD_REQUEST,
    HttpStatus.UNAUTHORIZED,
    HttpStatus.FORBIDDEN,
    HttpStatus.NOT_FOUND,
    HttpStatus.CONFLICT,
    HttpStatus.UNPROCESSABLE_ENTITY,
    HttpStatus.INTERNAL_SERVER_ERROR,
    ...extras,
  ];

  return applyDecorators(
    ApiExtraModels(ApiErrorResponseDto),
    ...standardErrors.map((status) =>
      ApiResponse({
        status,
        description: descriptions[status] ?? 'Request failed',
        type: ApiErrorResponseDto,
      }),
    ),
  );
}

/** Documents an endpoint whose success response has no body at all. */
export function ApiNoContentResponse(description = 'No content') {
  return ApiResponse({ status: HttpStatus.NO_CONTENT, description });
}

function applyEnvelope(
  envelope: Type<unknown>,
  extraModels: Array<Type<unknown>>,
  status: HttpStatus,
  description: string,
  properties: NonNullable<ResponseSchema['properties']>,
) {
  const schema: ResponseSchema = {
    allOf: [{ $ref: getSchemaPath(envelope) }, { properties }],
  };

  return applyDecorators(
    ApiExtraModels(envelope, ...extraModels),
    ApiResponse({ status, description, schema }),
  );
}
