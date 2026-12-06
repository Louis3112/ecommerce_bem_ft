import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '@/shared/pagination/pagination.dto.js';
import type {
  ProductSaleType,
  ProductStatus,
} from '@/platform/database/schema/products.js';

export const PRODUCT_STATUSES: ProductStatus[] = [
  'draft',
  'published',
  'archived',
];
export const PRODUCT_SALE_TYPES: ProductSaleType[] = [
  'ready_stock',
  'preorder',
];
export const PRODUCT_SORTS = [
  'position',
  'newest',
  'name',
  'price_asc',
  'price_desc',
] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export class CreateVariantDto {
  @ApiPropertyOptional({
    example: 'L',
    description: 'Null for a one size item',
  })
  @IsString()
  @MaxLength(16)
  @IsOptional()
  size?: string;

  @ApiPropertyOptional({ example: 'Black' })
  @IsString()
  @MaxLength(32)
  @IsOptional()
  color?: string;

  @ApiPropertyOptional({
    example: 'Oversized',
    description:
      'Null for products whose variants differ by size and colour alone',
  })
  @IsString()
  @MaxLength(32)
  @IsOptional()
  model?: string;

  @ApiPropertyOptional({
    description:
      'Generated from the product slug, size, colour and model when omitted',
    example: 'hoodie-l-black-oversized',
  })
  @IsString()
  @MaxLength(64)
  @IsOptional()
  sku?: string;

  @ApiPropertyOptional({
    description: 'Integer rupiah, overrides the product base price when set',
    example: 159000,
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  price?: number;

  @ApiPropertyOptional({ example: 12, default: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  stock?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  position?: number;
}

export class CreateImageDto {
  @ApiProperty({
    example: 'https://cdn.example.com/products/hoodie-front.webp',
  })
  @IsUrl({ require_tld: false })
  url: string;

  @ApiPropertyOptional({ example: 'Hoodie, front view' })
  @IsString()
  @MaxLength(160)
  @IsOptional()
  alt?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  position?: number;
}

export class CreateProductDto {
  @ApiProperty({ example: 'Faculty Hoodie' })
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  name: string;

  @ApiPropertyOptional({
    description: 'Generated from the name when omitted, and always kept unique',
    example: 'faculty-hoodie',
  })
  @IsString()
  @MaxLength(140)
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({ example: 'Heavyweight cotton, embroidered logo.' })
  @IsString()
  @MaxLength(4000)
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 149000, description: 'Integer rupiah' })
  @IsInt()
  @Min(0)
  basePrice: number;

  @ApiPropertyOptional({
    example: 0,
    description: 'Display priority order; smaller values appear first',
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  position?: number;

  @ApiPropertyOptional({
    example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40',
    description: 'Category id, from GET /categories',
  })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({
    enum: PRODUCT_STATUSES,
    default: 'draft',
    example: 'published',
  })
  @IsEnum(PRODUCT_STATUSES)
  @IsOptional()
  status?: ProductStatus;

  @ApiPropertyOptional({
    enum: PRODUCT_SALE_TYPES,
    default: 'ready_stock',
    example: 'preorder',
  })
  @IsEnum(PRODUCT_SALE_TYPES)
  @IsOptional()
  saleType?: ProductSaleType;

  @ApiPropertyOptional({
    example: '2026-12-01T00:00:00.000Z',
    description: 'ISO-8601 timestamp when pre-order opens; omit for immediate',
  })
  @IsISO8601()
  @IsOptional()
  preorderStartsAt?: string;

  @ApiPropertyOptional({
    example: '2026-12-20T23:59:59.000Z',
    description: 'ISO-8601 timestamp when pre-order closes; omit for no cutoff',
  })
  @IsISO8601()
  @IsOptional()
  preorderEndsAt?: string;

  @ApiPropertyOptional({
    example: 'Estimasi produksi 14 hari kerja setelah PO ditutup',
  })
  @IsString()
  @MaxLength(300)
  @IsOptional()
  preorderNote?: string;

  @ApiPropertyOptional({
    type: () => [CreateVariantDto],
    description: 'A product without variants gets one default variant, stock 0',
  })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CreateVariantDto)
  @IsOptional()
  variants?: CreateVariantDto[];

  @ApiPropertyOptional({ type: () => [CreateImageDto] })
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CreateImageDto)
  @IsOptional()
  images?: CreateImageDto[];
}

export class UpdateProductDto {
  @ApiPropertyOptional({ example: 'Faculty Hoodie' })
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 'faculty-hoodie' })
  @IsString()
  @MaxLength(140)
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({ example: 'Heavyweight cotton, sablon plastisol' })
  @IsString()
  @MaxLength(4000)
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 159000 })
  @IsInt()
  @Min(0)
  @IsOptional()
  basePrice?: number;

  @ApiPropertyOptional({
    example: 0,
    description: 'Display priority order; smaller values appear first',
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  position?: number;

  @ApiPropertyOptional({
    example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40',
    nullable: true,
    description: 'Pass null to clear the category',
  })
  @IsString()
  @IsOptional()
  categoryId?: string | null;

  @ApiPropertyOptional({ enum: PRODUCT_STATUSES, example: 'published' })
  @IsEnum(PRODUCT_STATUSES)
  @IsOptional()
  status?: ProductStatus;

  @ApiPropertyOptional({ enum: PRODUCT_SALE_TYPES, example: 'preorder' })
  @IsEnum(PRODUCT_SALE_TYPES)
  @IsOptional()
  saleType?: ProductSaleType;

  @ApiPropertyOptional({
    example: '2026-12-01T00:00:00.000Z',
    nullable: true,
    description: 'Pass null to clear the pre-order start timestamp',
  })
  @IsISO8601()
  @IsOptional()
  preorderStartsAt?: string | null;

  @ApiPropertyOptional({
    example: '2026-12-20T23:59:59.000Z',
    nullable: true,
    description: 'Pass null to clear the pre-order end timestamp',
  })
  @IsISO8601()
  @IsOptional()
  preorderEndsAt?: string | null;

  @ApiPropertyOptional({
    example: 'Estimasi produksi 14 hari kerja setelah PO ditutup',
    nullable: true,
    description: 'Pass null to clear the pre-order note',
  })
  @IsString()
  @MaxLength(300)
  @IsOptional()
  preorderNote?: string | null;
}

export class UpdateVariantDto {
  @ApiPropertyOptional({ example: 'L' })
  @IsString()
  @MaxLength(16)
  @IsOptional()
  size?: string;

  @ApiPropertyOptional({ example: 'Black' })
  @IsString()
  @MaxLength(32)
  @IsOptional()
  color?: string;

  @ApiPropertyOptional({
    example: 'Oversized',
    nullable: true,
    description: 'Pass null to clear it',
  })
  @IsString()
  @MaxLength(32)
  @IsOptional()
  model?: string | null;

  @ApiPropertyOptional({
    example: 159000,
    nullable: true,
    description: 'Pass null to clear it',
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  price?: number | null;

  @ApiPropertyOptional({
    example: 3,
    description: 'Absolute stock, not a delta',
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  stock?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @Min(0)
  @IsOptional()
  position?: number;
}

export class ReorderProductsDto {
  @ApiProperty({
    type: [String],
    description:
      'Product ids in desired display order (index becomes position; any remaining products keep their relative order after them)',
    example: [
      '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40',
      '4c7e2b91-0d5a-4f3c-9e8b-2a6d1f0c7b35',
    ],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @IsUUID('4', { each: true })
  productIds: string[];
}

export class ReorderVariantsDto {
  @ApiProperty({
    type: [String],
    description:
      'All variant ids for this product in the desired display order (index becomes position)',
    example: [
      '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40',
      '4c7e2b91-0d5a-4f3c-9e8b-2a6d1f0c7b35',
    ],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID('4', { each: true })
  variantIds: string[];
}

export class UpdateImageDto {
  @ApiPropertyOptional({ example: 'https://cdn.example.com/hoodie-back.webp' })
  @IsUrl({ require_tld: false })
  @IsOptional()
  url?: string;

  @ApiPropertyOptional({ example: 'Back view', nullable: true })
  @IsString()
  @MaxLength(160)
  @IsOptional()
  alt?: string | null;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @Min(0)
  @IsOptional()
  position?: number;
}

export class BulkUpdateVariantItemDto extends UpdateVariantDto {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  @IsUUID('4')
  id: string;
}

export class BulkUpdateImageItemDto {
  @ApiProperty({ example: '4c7e2b91-0d5a-4f3c-9e8b-2a6d1f0c7b35' })
  @IsUUID('4')
  id: string;

  @ApiPropertyOptional({ example: 'Tampak depan', nullable: true })
  @IsString()
  @MaxLength(160)
  @IsOptional()
  alt?: string | null;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  position?: number;
}

export class BulkSaveProductDto {
  @ApiPropertyOptional({ type: () => UpdateProductDto })
  @ValidateNested()
  @Type(() => UpdateProductDto)
  @IsOptional()
  product?: UpdateProductDto;

  @ApiPropertyOptional({ type: () => [CreateVariantDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CreateVariantDto)
  @IsOptional()
  createVariants?: CreateVariantDto[];

  @ApiPropertyOptional({ type: () => [BulkUpdateVariantItemDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => BulkUpdateVariantItemDto)
  @IsOptional()
  updateVariants?: BulkUpdateVariantItemDto[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('4', { each: true })
  @IsOptional()
  deleteVariantIds?: string[];

  @ApiPropertyOptional({ type: () => [CreateImageDto] })
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CreateImageDto)
  @IsOptional()
  createImages?: CreateImageDto[];

  @ApiPropertyOptional({ type: () => [BulkUpdateImageItemDto] })
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => BulkUpdateImageItemDto)
  @IsOptional()
  updateImages?: BulkUpdateImageItemDto[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID('4', { each: true })
  @IsOptional()
  deleteImageIds?: string[];
}

export class ProductQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Category slug', example: 'apparel' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Case insensitive match on the product name',
  })
  @IsString()
  @MaxLength(80)
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({
    description: 'Only products with this size in stock',
    example: 'L',
  })
  @IsString()
  @MaxLength(16)
  @IsOptional()
  size?: string;

  @ApiPropertyOptional({ enum: PRODUCT_SORTS, default: 'position' })
  @IsEnum(PRODUCT_SORTS)
  @IsOptional()
  sort?: ProductSort;
}

export class AdminProductQueryDto extends ProductQueryDto {
  @ApiPropertyOptional({
    enum: PRODUCT_STATUSES,
    description: 'Defaults to every status',
  })
  @IsEnum(PRODUCT_STATUSES)
  @IsOptional()
  status?: ProductStatus;
}

export class VariantDto {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  id: string;

  @ApiProperty({ example: 'hoodie-l-black' })
  sku: string;

  @ApiPropertyOptional({ nullable: true, example: 'L' })
  size: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Black' })
  color: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Oversized' })
  model: string | null;

  @ApiProperty({
    description:
      'Effective price, so a client never has to resolve the override',
    example: 149000,
  })
  price: number;

  @ApiProperty({ example: 12 })
  stock: number;

  @ApiProperty({ example: true })
  available: boolean;

  @ApiProperty({
    example: 0,
    description: 'Display priority order; smaller values appear first',
  })
  position: number;
}

export class ProductImageDto {
  @ApiProperty({ example: '4c7e2b91-0d5a-4f3c-9e8b-2a6d1f0c7b35' })
  id: string;

  @ApiProperty({
    example: 'https://cdn.example.com/products/hoodie-front.webp',
  })
  url: string;

  @ApiPropertyOptional({ nullable: true, example: 'Hoodie, front view' })
  alt: string | null;

  @ApiProperty({ example: 0 })
  position: number;
}

export class ProductSummaryDto {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  id: string;

  @ApiProperty({ example: 'faculty-hoodie' })
  slug: string;

  @ApiProperty({ example: 'Faculty Hoodie' })
  name: string;

  @ApiProperty({
    example: 0,
    description: 'Display priority order; smaller values appear first',
  })
  position: number;

  @ApiProperty({
    description:
      'Cheapest buyable price, so a "from" label needs no client maths',
    example: 149000,
  })
  priceFrom: number;

  @ApiProperty({ example: true })
  inStock: boolean;

  @ApiProperty({ enum: PRODUCT_SALE_TYPES, example: 'ready_stock' })
  saleType: ProductSaleType;

  @ApiProperty({ example: false })
  preorderOpen: boolean;

  @ApiPropertyOptional({
    nullable: true,
    example: '2026-12-01T00:00:00.000Z',
  })
  preorderStartsAt: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: '2026-12-20T23:59:59.000Z',
  })
  preorderEndsAt: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Estimasi produksi 14 hari kerja setelah PO ditutup',
  })
  preorderNote: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Apparel' })
  categoryName: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'apparel' })
  categorySlug: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'https://cdn.example.com/products/hoodie-front.webp',
  })
  primaryImageUrl: string | null;
}

export class ProductDetailDto {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  id: string;

  @ApiProperty({ example: 'faculty-hoodie' })
  slug: string;

  @ApiProperty({ example: 'Faculty Hoodie' })
  name: string;

  @ApiProperty({
    example: 0,
    description: 'Display priority order; smaller values appear first',
  })
  position: number;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Heavyweight cotton, sablon plastisol',
  })
  description: string | null;

  @ApiProperty({
    enum: ['draft', 'published', 'archived'],
    example: 'published',
  })
  status: ProductStatus;

  @ApiProperty({ example: 149000 })
  basePrice: number;

  @ApiProperty({
    description: 'Cheapest buyable variant price',
    example: 149000,
  })
  priceFrom: number;

  @ApiProperty({ example: true })
  inStock: boolean;

  @ApiProperty({ enum: PRODUCT_SALE_TYPES, example: 'ready_stock' })
  saleType: ProductSaleType;

  @ApiProperty({ example: false })
  preorderOpen: boolean;

  @ApiPropertyOptional({
    nullable: true,
    example: '2026-12-01T00:00:00.000Z',
  })
  preorderStartsAt: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: '2026-12-20T23:59:59.000Z',
  })
  preorderEndsAt: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Estimasi produksi 14 hari kerja setelah PO ditutup',
  })
  preorderNote: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Apparel' })
  categoryName: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'apparel' })
  categorySlug: string | null;

  @ApiProperty({ example: '2026-02-14T09:30:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-02-14T09:30:00.000Z' })
  updatedAt: string;

  @ApiProperty({ type: () => [VariantDto] })
  variants: VariantDto[];

  @ApiProperty({ type: () => [ProductImageDto] })
  images: ProductImageDto[];

  @ApiProperty({
    description: 'Distinct sizes across variants, for a filter row',
    example: ['S', 'M', 'L'],
  })
  sizes: string[];
}
