import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import { CatalogService } from './catalog.service.js';
import { CategoryDto } from './dto/category.dto.js';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Categories with their published product counts' })
  @ApiDataResponse(CategoryDto, {
    description: 'Every category',
    isArray: true,
  })
  @ApiStandardErrors()
  list(): Promise<CategoryDto[]> {
    return this.catalog.listCategories();
  }
}
