import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import type { PaginatedData } from '@/shared/pagination/pagination.dto.js';
import { CatalogService } from './catalog.service.js';
import { ProductQueryDto } from './dto/product.dto.js';
import { ProductDetailDto, ProductSummaryDto } from './dto/product.dto.js';

/**
 * Public catalogue. Only `published` products exist here: a draft is not
 * reachable by slug either, it answers 404 rather than a partial record.
 */
@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Published products',
    description:
      'Filters combine. `size` keeps only products with that size in stock, `sort` by price uses the base price.',
  })
  @ApiPaginatedResponse(ProductSummaryDto)
  @ApiStandardErrors()
  list(
    @Query() query: ProductQueryDto,
  ): Promise<PaginatedData<ProductSummaryDto>> {
    return this.catalog.listProducts(query, { publishedOnly: true });
  }

  @Get(':slug')
  @Public()
  @ApiOperation({
    summary: 'One published product, with its variants and images',
  })
  @ApiDataResponse(ProductDetailDto)
  @ApiStandardErrors()
  detail(@Param('slug') slug: string): Promise<ProductDetailDto> {
    return this.catalog.getPublishedProduct(slug);
  }
}
