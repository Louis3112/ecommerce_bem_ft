import { ApiProperty, getSchemaPath } from '@nestjs/swagger';
import { ErrorCode } from '@/shared/errors/error-code.js';
import { PaginationMetaDto } from '@/shared/pagination/pagination.dto.js';

export class ResponseMetaDto {
  @ApiProperty({
    description: 'Correlation id of this request',
    example: '3f8c1f5e-6a1f-4d2e-9c3d-8b7a5e4f2c10',
  })
  requestId: string;

  @ApiProperty({
    description: 'ISO 8601 timestamp of when the response was produced',
    example: '2026-02-14T09:30:00.000Z',
  })
  timestamp: string;
}

export class ApiResponseDto<T> {
  @ApiProperty({ description: 'Response payload' })
  data: T;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta: ResponseMetaDto;
}

export class PaginatedResponseDto<T> {
  @ApiProperty({ description: 'Page of results', isArray: true })
  data: T[];

  @ApiProperty({
    description: 'Pagination meta merged with the standard response meta',
    example: {
      page: 1,
      perPage: 20,
      total: 137,
      totalPages: 7,
      requestId: '3f8c1f5e-6a1f-4d2e-9c3d-8b7a5e4f2c10',
      timestamp: '2026-02-14T09:30:00.000Z',
    },
    allOf: [
      { $ref: getSchemaPath(ResponseMetaDto) },
      { $ref: getSchemaPath(PaginationMetaDto) },
    ],
  })
  meta: ResponseMetaDto & PaginationMetaDto;
}

export class ApiErrorDetailDto {
  @ApiProperty({
    description: 'Request path of the rejected field',
    example: 'items.0.quantity',
  })
  field: string;

  @ApiProperty({ example: 'quantity must not be less than 1' })
  message: string;
}

export class ApiErrorDto {
  @ApiProperty({
    enum: Object.values(ErrorCode),
    example: ErrorCode.VALIDATION_ERROR,
  })
  code: ErrorCode;

  @ApiProperty({
    description: 'Human readable summary, safe to show to a client',
    example: 'Request validation failed',
  })
  message: string;

  @ApiProperty({
    description: 'Present only when the error carries field level information',
    type: () => [ApiErrorDetailDto],
    required: false,
  })
  details?: ApiErrorDetailDto[];

  @ApiProperty({ example: '3f8c1f5e-6a1f-4d2e-9c3d-8b7a5e4f2c10' })
  requestId: string;

  @ApiProperty({ example: '2026-02-14T09:30:00.000Z' })
  timestamp: string;
}

export class ApiErrorResponseDto {
  @ApiProperty({ type: () => ApiErrorDto })
  error: ApiErrorDto;
}
