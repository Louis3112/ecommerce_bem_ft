import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

/**
 * Every route that takes a single UUID path param. Without this, `/orders/1`
 * reaches the query builder as a string, Postgres throws a UUID parse error,
 * and the client gets a 500 for what is really a 422: the identifier was
 * never valid. The filter can only envelope what validation lets through.
 */
export class UuidParam {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  @IsUUID()
  id: string;
}

export class UuidVariantParam {
  @ApiProperty({
    example: '7a3e5f2b-8c40-4d2e-9c3d-8b7a5e4f2c10',
    description:
      'Variant UUID from a product response, not the SKU. SKUs look like TUMBLER-LIMITED-GOLD and are rejected here.',
  })
  @IsUUID()
  variantId!: string;
}

export class UuidProductVariantParam {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  @IsUUID()
  id!: string;

  @ApiProperty({
    example: '7a3e5f2b-8c40-4d2e-9c3d-8b7a5e4f2c10',
    description:
      'Variant UUID from a product response, not the SKU. SKUs look like TUMBLER-LIMITED-GOLD and are rejected here.',
  })
  @IsUUID()
  variantId!: string;
}

export class UuidPairParam {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  @IsUUID()
  id!: string;

  @ApiProperty({ example: '7a3e5f2b-8c40-4d2e-9c3d-8b7a5e4f2c10' })
  @IsUUID()
  imageId!: string;
}
