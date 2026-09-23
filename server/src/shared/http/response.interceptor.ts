import type {
  CallHandler,
  ExecutionContext,
  NestInterceptor,
} from '@nestjs/common';
import { Injectable, StreamableFile } from '@nestjs/common';
import { map, type Observable } from 'rxjs';
import type {
  ApiResponseDto,
  PaginatedResponseDto,
} from '@/shared/http/response.dto.js';
import type { PaginationMetaDto } from '@/shared/pagination/pagination.dto.js';
import { PaginatedData } from '@/shared/pagination/pagination.dto.js';
import type { RequestWithId } from '@/shared/http/request-id.middleware.js';

type InterceptedResponse =
  ApiResponseDto<unknown> | PaginatedResponseDto<unknown> | StreamableFile;

@Injectable()
export class ResponseInterceptor implements NestInterceptor<
  unknown,
  InterceptedResponse
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<unknown>,
  ): Observable<InterceptedResponse> {
    const request = context.switchToHttp().getRequest<RequestWithId>();

    return next.handle().pipe(
      map((payload): InterceptedResponse => {
        if (payload instanceof StreamableFile) {
          return payload;
        }

        const requestId = request.requestId;
        const timestamp = new Date().toISOString();

        if (isPaginatedData(payload)) {
          return {
            data: payload.items,
            meta: {
              page: payload.meta.page,
              perPage: payload.meta.perPage,
              total: payload.meta.total,
              totalPages: payload.meta.totalPages,
              requestId,
              timestamp,
            },
          };
        }

        return { data: payload ?? null, meta: { requestId, timestamp } };
      }),
    );
  }
}

function isPaginatedData(value: unknown): value is PaginatedData<unknown> {
  if (value instanceof PaginatedData) {
    return true;
  }

  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as { items?: unknown; meta?: unknown };

  return Array.isArray(candidate.items) && isPaginationMeta(candidate.meta);
}

function isPaginationMeta(value: unknown): value is PaginationMetaDto {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const meta = value as Partial<PaginationMetaDto>;

  return [meta.page, meta.perPage, meta.total, meta.totalPages].every(
    (field) => typeof field === 'number',
  );
}
