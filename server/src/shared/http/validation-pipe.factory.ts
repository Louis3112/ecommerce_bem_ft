import type { ArgumentMetadata, PipeTransform } from '@nestjs/common';
import { HttpStatus, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { ApiException } from '@/shared/http/exception.js';
import type { ApiErrorDetailDto } from '@/shared/http/response.dto.js';
import { ErrorCode } from '@/shared/errors/error-code.js';

export const VALIDATION_FAILED_MESSAGE = 'Request validation failed';

export function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): ApiErrorDetailDto[] {
  return errors.flatMap((error) => {
    const name =
      error.property === undefined || error.property === ''
        ? '_'
        : error.property;
    const path = parentPath === '' ? name : `${parentPath}.${name}`;
    const own = Object.values(error.constraints ?? {}).map((message) => ({
      field: path,
      message,
    }));

    return [...own, ...flattenValidationErrors(error.children ?? [], path)];
  });
}

function buildPipe(forbidNonWhitelisted: boolean): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted,
    transform: true,
    exceptionFactory: (errors: ValidationError[]) =>
      new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, {
        code: ErrorCode.VALIDATION_ERROR,
        message: VALIDATION_FAILED_MESSAGE,
        details: flattenValidationErrors(errors),
      }),
  });
}

class ContractValidationPipe implements PipeTransform {
  private readonly strict = buildPipe(true);
  private readonly lenientQuery = buildPipe(false);

  transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
    const pipe = metadata.type === 'query' ? this.lenientQuery : this.strict;

    return pipe.transform(value, metadata);
  }
}

export function createValidationPipe(): PipeTransform {
  return new ContractValidationPipe();
}
