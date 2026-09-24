import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiNoContentResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import { CatalogAdminService } from './catalog.service.js';
import { UuidParam } from '@/shared/http/uuid-param.dto.js';
import {
  CategoryDto,
  CreateCategoryDto,
  UpdateCategoryDto,
} from '@/features/catalog/dto/category.dto.js';

/**
 * Writes only. Categories have no admin-only fields, so the public list in
 * `categories.controller.ts` already returns everything an admin needs.
 */
@ApiTags('admin')
@Roles('admin')
@Controller('admin/categories')
export class AdminCategoriesController {
  constructor(private readonly admin: CatalogAdminService) {}

  @Post()
  @ApiOperation({ summary: 'Create a category' })
  @ApiDataResponse(CategoryDto, {
    status: HttpStatus.CREATED,
    description: 'Category created',
  })
  @ApiStandardErrors()
  create(@Body() body: CreateCategoryDto): Promise<{ id: string }> {
    return this.admin.createCategory(body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Rename or reorder a category' })
  @ApiNoContentResponse('Category updated, no body is sent')
  @ApiStandardErrors()
  update(
    @Param() params: UuidParam,
    @Body() body: UpdateCategoryDto,
  ): Promise<void> {
    return this.admin.updateCategory(params.id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a category',
    description: 'Products keep existing: their category becomes empty.',
  })
  @ApiNoContentResponse('Category deleted, no body is sent')
  @ApiStandardErrors()
  remove(@Param() params: UuidParam): Promise<void> {
    return this.admin.deleteCategory(params.id);
  }
}
