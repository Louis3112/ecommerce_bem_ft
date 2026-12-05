import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

export const MAX_LINE_QUANTITY = 99;

export class AddCartItemDto {
  @ApiProperty({
    example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40',
    description: 'Variant id, from a product detail response',
  })
  @IsUUID()
  variantId: string;

  @ApiPropertyOptional({
    example: 1,
    default: 1,
    minimum: 1,
    maximum: MAX_LINE_QUANTITY,
  })
  @IsInt()
  @Min(1)
  @Max(MAX_LINE_QUANTITY)
  @IsOptional()
  quantity?: number;
}

export class UpdateCartItemDto {
  @ApiProperty({
    example: 2,
    minimum: 1,
    maximum: MAX_LINE_QUANTITY,
    description: 'Absolute quantity',
  })
  @IsInt()
  @Min(1)
  @Max(MAX_LINE_QUANTITY)
  quantity: number;
}

export class CartItemDto {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  variantId: string;

  @ApiProperty({ example: 'FACULTY-HOODIE-L-BLACK' })
  sku: string;

  @ApiProperty({ example: 'Faculty Hoodie' })
  productName: string;

  @ApiProperty({ example: 'faculty-hoodie' })
  productSlug: string;

  @ApiPropertyOptional({ nullable: true, example: 'L' })
  size: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Black' })
  color: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Oversized' })
  model: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'https://cdn.example.com/hoodie.webp',
  })
  imageUrl: string | null;

  @ApiProperty({ example: 1 })
  quantity: number;

  @ApiProperty({
    description: 'Effective unit price, variant override already applied',
    example: 149000,
  })
  unitPrice: number;

  @ApiProperty({ example: 149000 })
  lineTotal: number;

  @ApiProperty({
    description:
      'Stock available right now, so a client can warn before checkout',
    example: 11,
  })
  stock: number;

  @ApiProperty({
    description: 'False when the cart asks for more than the stock left',
    example: true,
  })
  available: boolean;
}

export class CartDto {
  @ApiProperty({ type: () => [CartItemDto] })
  items: CartItemDto[];

  @ApiProperty({
    description: 'Sum of the line totals, delivery not included',
    example: 149000,
  })
  subtotal: number;

  @ApiProperty({ description: 'Sum of quantities', example: 2 })
  itemCount: number;

  @ApiProperty({
    description:
      'True when a line asks for more than the stock left, which checkout would refuse',
    example: false,
  })
  hasUnavailableItems: boolean;
}
