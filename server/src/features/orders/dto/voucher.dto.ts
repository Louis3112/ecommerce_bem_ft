import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class VoucherDto {
  @ApiProperty({ example: '0f2a4c1e-3b6d-4c8f-9a1e-2d5b7c9e0f13' })
  id: string;

  @ApiProperty({ example: 'HEMAT10' })
  code: string;

  @ApiPropertyOptional({ nullable: true, example: 10 })
  percentOff: number | null;

  @ApiPropertyOptional({ nullable: true, example: 15000 })
  amountOff: number | null;

  @ApiProperty({ example: 0 })
  minSubtotal: number;

  @ApiPropertyOptional({ nullable: true, example: 100 })
  maxUses: number | null;

  @ApiProperty({ example: 3 })
  usedCount: number;

  @ApiProperty({ example: true })
  isActive: boolean;
}

export class CreateVoucherDto {
  @ApiProperty({ example: 'HEMAT10' })
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[A-Za-z0-9_-]+$/, {
    message: 'code may only contain letters, numbers, dash and underscore',
  })
  code: string;

  @ApiPropertyOptional({ example: 10, minimum: 1, maximum: 100 })
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  percentOff?: number;

  @ApiPropertyOptional({ example: 15000, minimum: 1 })
  @IsInt()
  @Min(1)
  @IsOptional()
  amountOff?: number;

  @ApiPropertyOptional({ example: 50000, default: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  minSubtotal?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsInt()
  @Min(1)
  @IsOptional()
  maxUses?: number;

  @ApiPropertyOptional({ example: '2026-09-01T00:00:00.000Z' })
  @IsDateString()
  @IsOptional()
  startsAt?: string;

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59.000Z' })
  @IsDateString()
  @IsOptional()
  endsAt?: string;
}

export class UpdateVoucherDto {
  @ApiProperty({ example: false })
  @IsBoolean()
  isActive: boolean;
}
