import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export const DEFAULT_PAGE = 1;
export const DEFAULT_PER_PAGE = 20;
export const MAX_PER_PAGE = 100;

export class PaginationQueryDto {
  @ApiPropertyOptional({ default: DEFAULT_PAGE, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page: number = DEFAULT_PAGE;

  @ApiPropertyOptional({
    default: DEFAULT_PER_PAGE,
    minimum: 1,
    maximum: MAX_PER_PAGE,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PER_PAGE)
  @IsOptional()
  perPage: number = DEFAULT_PER_PAGE;

  get offset(): number {
    return (this.page - 1) * this.perPage;
  }
}

export class PaginationMetaDto {
  @ApiProperty({ example: DEFAULT_PAGE })
  page: number;

  @ApiProperty({ example: DEFAULT_PER_PAGE })
  perPage: number;

  @ApiProperty({
    description: 'Total rows matching the query, ignoring pagination',
    example: 137,
  })
  total: number;

  @ApiProperty({ description: 'Zero when there are no rows', example: 7 })
  totalPages: number;
}

export class PaginatedData<T> {
  constructor(
    readonly items: T[],
    readonly meta: PaginationMetaDto,
  ) {}
}

export function paginate<T>(
  items: T[],
  total: number,
  query: Pick<PaginationQueryDto, 'page' | 'perPage'>,
): PaginatedData<T> {
  return new PaginatedData(items, {
    page: query.page,
    perPage: query.perPage,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / query.perPage),
  });
}
