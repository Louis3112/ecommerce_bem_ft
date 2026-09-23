import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Apparel' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @ApiPropertyOptional({
    example: 10,
    default: 0,
    description: 'Lower sorts first',
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  sortOrder?: number;
}

export class UpdateCategoryDto {
  @ApiPropertyOptional({ example: 'Apparel' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 10 })
  @IsInt()
  @Min(0)
  @IsOptional()
  sortOrder?: number;
}

export class CategoryDto {
  @ApiProperty({ example: '0f2a4c1e-3b6d-4c8f-9a1e-2d5b7c9e0f13' })
  id: string;

  @ApiProperty({ example: 'Apparel' })
  name: string;

  @ApiProperty({ example: 'apparel' })
  slug: string;

  @ApiProperty({ example: 10 })
  sortOrder: number;

  @ApiProperty({
    description: 'Published products in this category',
    example: 12,
  })
  productCount: number;
}
