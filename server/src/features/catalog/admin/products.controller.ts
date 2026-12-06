import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadedFile, UseInterceptors } from '@nestjs/common';
import { memoryStorage } from 'multer';
import { Roles } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiNoContentResponse,
  ApiPaginatedResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import { ApiException } from '@/shared/http/exception.js';
import { UuidParam } from '@/shared/http/uuid-param.dto.js';
import {
  UuidPairParam,
  UuidProductVariantParam,
} from '@/shared/http/uuid-param.dto.js';
import type { PaginatedData } from '@/shared/pagination/pagination.dto.js';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  isAllowedImageType,
} from '@/platform/storage/image-upload.js';
import { CatalogAdminService } from './catalog.service.js';
import { CatalogService } from '../catalog.service.js';
import {
  AdminProductQueryDto,
  BulkSaveProductDto,
  CreateImageDto,
  CreateProductDto,
  CreateVariantDto,
  ReorderProductsDto,
  ReorderVariantsDto,
  UpdateImageDto,
  UpdateProductDto,
  UpdateVariantDto,
} from '@/features/catalog/dto/product.dto.js';
import {
  ProductDetailDto,
  ProductSummaryDto,
} from '@/features/catalog/dto/product.dto.js';

@ApiTags('admin')
@Roles('admin')
@Controller('admin/products')
export class AdminProductsController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly admin: CatalogAdminService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Products in any status, drafts included' })
  @ApiPaginatedResponse(ProductSummaryDto)
  @ApiStandardErrors()
  list(
    @Query() query: AdminProductQueryDto,
  ): Promise<PaginatedData<ProductSummaryDto>> {
    return this.catalog.listProducts(query, { publishedOnly: false });
  }

  @Get(':id')
  @ApiOperation({ summary: 'One product by id, in any status' })
  @ApiDataResponse(ProductDetailDto)
  @ApiStandardErrors()
  detail(@Param() params: UuidParam): Promise<ProductDetailDto> {
    return this.catalog.getProductById(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a product',
    description:
      'Variants and images can be sent inline. A product with no variants gets one default variant so stock always has a home.',
  })
  @ApiDataResponse(ProductDetailDto, {
    status: HttpStatus.CREATED,
    description: 'Product created',
  })
  @ApiStandardErrors()
  create(@Body() body: CreateProductDto): Promise<ProductDetailDto> {
    return this.admin.createProduct(body);
  }

  @Patch('reorder')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Reorder products atomically',
    description:
      'Writes sequential 0..n-1 positions matching productIds order in a single transaction, normalizing legacy rows and controlling homepage display priority.',
  })
  @ApiNoContentResponse('Products reordered, no body is sent')
  @ApiStandardErrors()
  reorderProducts(@Body() body: ReorderProductsDto): Promise<void> {
    return this.admin.reorderProducts(body.productIds);
  }

  @Patch(':id/bulk')
  @ApiOperation({
    summary: 'Save product info, variants, and image changes atomically',
    description:
      'Commits product metadata, variant creates/updates/deletes/positions, and image updates/deletes/positions inside a single transaction.',
  })
  @ApiDataResponse(ProductDetailDto)
  @ApiStandardErrors()
  saveBulk(
    @Param() params: UuidParam,
    @Body() body: BulkSaveProductDto,
  ): Promise<ProductDetailDto> {
    return this.admin.saveProductBulk(params.id, body);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update the product itself, not its variants or images',
  })
  @ApiDataResponse(ProductDetailDto)
  @ApiStandardErrors()
  update(
    @Param() params: UuidParam,
    @Body() body: UpdateProductDto,
  ): Promise<ProductDetailDto> {
    return this.admin.updateProduct(params.id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Archive a product',
    description:
      'Sets the status to archived instead of deleting, because order items will reference it. Archived products stay visible here and disappear from the public catalogue.',
  })
  @ApiNoContentResponse('Product archived, no body is sent')
  @ApiStandardErrors()
  archive(@Param() params: UuidParam): Promise<void> {
    return this.admin.archiveProduct(params.id);
  }

  @Post(':id/variants')
  @ApiOperation({ summary: 'Add a size or colour variant' })
  @ApiDataResponse(ProductDetailDto, {
    status: HttpStatus.CREATED,
    description: 'Variant added',
  })
  @ApiStandardErrors()
  createVariant(
    @Param() params: UuidParam,
    @Body() body: CreateVariantDto,
  ): Promise<ProductDetailDto> {
    return this.admin.createVariant(params.id, body);
  }

  @Patch(':id/variants/reorder')
  @ApiOperation({
    summary: 'Reorder all variants of a product atomically',
    description:
      'Writes sequential 0..n-1 positions matching variantIds order in a single transaction.',
  })
  @ApiDataResponse(ProductDetailDto)
  @ApiStandardErrors()
  reorderVariants(
    @Param() params: UuidParam,
    @Body() body: ReorderVariantsDto,
  ): Promise<ProductDetailDto> {
    return this.admin.reorderVariants(params.id, body.variantIds);
  }

  @Patch(':id/variants/:variantId')
  @ApiOperation({
    summary: 'Update a variant',
    description: 'Stock is set absolutely, so a restock sends the new count.',
  })
  @ApiDataResponse(ProductDetailDto)
  @ApiStandardErrors()
  updateVariant(
    @Param() params: UuidProductVariantParam,
    @Body() body: UpdateVariantDto,
  ): Promise<ProductDetailDto> {
    return this.admin.updateVariant(params.id, params.variantId, body);
  }

  @Delete(':id/variants/:variantId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a variant',
    description:
      'Only safe while no order references it, which becomes an archive later.',
  })
  @ApiNoContentResponse('Variant deleted, no body is sent')
  @ApiStandardErrors()
  deleteVariant(@Param() params: UuidProductVariantParam): Promise<void> {
    return this.admin.deleteVariant(params.id, params.variantId);
  }

  @Post(':id/images')
  @ApiOperation({
    summary: 'Attach an image by URL',
    description:
      'Uploading bytes to object storage is the next slice; this stores the URL.',
  })
  @ApiDataResponse(ProductDetailDto, {
    status: HttpStatus.CREATED,
    description: 'Image attached',
  })
  @ApiStandardErrors()
  createImage(
    @Param() params: UuidParam,
    @Body() body: CreateImageDto,
  ): Promise<ProductDetailDto> {
    return this.admin.createImage(params.id, body);
  }

  @Post(':id/images/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (isAllowedImageType(file.mimetype)) {
          callback(null, true);
          return;
        }

        callback(
          ApiException.unsupportedMediaType(
            `Allowed image types: ${Object.keys(ALLOWED_IMAGE_TYPES).join(', ')}`,
          ),
          false,
        );
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary: 'Upload image bytes',
    description: `Up to ${Math.round(
      MAX_IMAGE_BYTES / 1024 / 1024,
    )} MB, one of ${Object.keys(ALLOWED_IMAGE_TYPES).join(
      ', ',
    )}. Stored by the configured driver and served from the returned URL.`,
  })
  @ApiDataResponse(ProductDetailDto, {
    status: HttpStatus.CREATED,
    description: 'Bytes stored and attached to the product',
  })
  @ApiStandardErrors([
    HttpStatus.PAYLOAD_TOO_LARGE,
    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
  ])
  uploadImage(
    @Param() params: UuidParam,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<ProductDetailDto> {
    if (!file) {
      throw ApiException.badRequest(
        'Attach the image as a multipart field named `file`',
      );
    }

    return this.admin.uploadImage(params.id, file);
  }

  @Patch(':id/images/:imageId')
  @ApiOperation({ summary: 'Update an image URL, alt text or order' })
  @ApiDataResponse(ProductDetailDto)
  @ApiStandardErrors()
  updateImage(
    @Param() params: UuidPairParam,
    @Body() body: UpdateImageDto,
  ): Promise<ProductDetailDto> {
    return this.admin.updateImage(params.id, params.imageId, body);
  }

  @Delete(':id/images/:imageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Detach an image' })
  @ApiNoContentResponse('Image deleted, no body is sent')
  @ApiStandardErrors()
  deleteImage(@Param() params: UuidPairParam): Promise<void> {
    return this.admin.deleteImage(params.id, params.imageId);
  }
}
