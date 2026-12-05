import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SETTING_DEFS } from '@/platform/database/schema/settings.js';
import type { PaymentMethod } from '@/platform/payments/payment-providers.js';

export class StoreSettingsDto {
  @ApiProperty({
    example: 24,
    description: 'Unpaid orders older than this many hours are cancelled',
    minimum: SETTING_DEFS.unpaid_order_ttl_hours.min,
    maximum: SETTING_DEFS.unpaid_order_ttl_hours.max,
  })
  unpaidOrderTtlHours: number;

  @ApiProperty({
    example: 60,
    description: 'A password reset link stays usable this many minutes',
    minimum: SETTING_DEFS.password_reset_ttl_minutes.min,
    maximum: SETTING_DEFS.password_reset_ttl_minutes.max,
  })
  passwordResetTtlMinutes: number;

  @ApiProperty({
    example: ['manual'],
    description:
      'Providers checkout may offer. Manual is always included; removing every gateway is failover to transfer, not an outage.',
  })
  paymentProviders: PaymentMethod[];

  @ApiProperty({
    example: true,
    description: 'False pauses checkout with a 503; reads stay open',
  })
  checkoutEnabled: boolean;

  @ApiProperty({
    example: true,
    description: 'False hides the delivery option, checkout is pickup-only',
  })
  deliveryEnabled: boolean;

  @ApiProperty({
    example: true,
    description: 'False lets unverified emails check out',
  })
  requireEmailVerification: boolean;

  @ApiProperty({
    example: true,
    description: 'False hides manual transfer from checkout',
  })
  manualEnabled: boolean;

  @ApiProperty({
    type: String,
    example: 'BCA',
    description: 'Transfer destination bank, null when unconfigured',
    nullable: true,
  })
  manualBankName: string | null;

  @ApiProperty({
    type: String,
    example: '8212345678',
    description: 'Transfer destination account number, null when unconfigured',
    nullable: true,
  })
  manualAccountNumber: string | null;

  @ApiProperty({
    type: String,
    example: 'FT UNESA Store',
    description: 'Transfer destination account holder, null when unconfigured',
    nullable: true,
  })
  manualAccountName: string | null;

  @ApiProperty({
    type: String,
    example: 'http://localhost:3000/uploads/settings/qris-123.png',
    description:
      'Uploaded static QRIS image URL for manual payment, null when unset',
    nullable: true,
  })
  manualQrisUrl: string | null;

  @ApiProperty({
    type: String,
    example: 'Gedung A1 Fakultas Teknik UNESA, Ketintang, Surabaya',
    description: 'Where buyers collect pickup orders, null when unset',
    nullable: true,
  })
  pickupLocation: string | null;

  @ApiProperty({
    type: String,
    example: 'Senin-Jumat 08.00-16.00 WIB',
    description: 'When the pickup counter is open, null when unset',
    nullable: true,
  })
  pickupHours: string | null;
}

export class UpdateStoreSettingsDto {
  @ApiPropertyOptional({
    example: 48,
    minimum: SETTING_DEFS.unpaid_order_ttl_hours.min,
    maximum: SETTING_DEFS.unpaid_order_ttl_hours.max,
  })
  @IsInt()
  @Min(SETTING_DEFS.unpaid_order_ttl_hours.min)
  @Max(SETTING_DEFS.unpaid_order_ttl_hours.max)
  @IsOptional()
  unpaidOrderTtlHours?: number;

  @ApiPropertyOptional({
    example: 120,
    minimum: SETTING_DEFS.password_reset_ttl_minutes.min,
    maximum: SETTING_DEFS.password_reset_ttl_minutes.max,
  })
  @IsInt()
  @Min(SETTING_DEFS.password_reset_ttl_minutes.min)
  @Max(SETTING_DEFS.password_reset_ttl_minutes.max)
  @IsOptional()
  passwordResetTtlMinutes?: number;

  @ApiPropertyOptional({
    example: ['manual', 'xendit'],
    description: 'Replaces the whole enabled list',
  })
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value)
      ? [...new Set(value.map((entry) => String(entry).trim().toLowerCase()))]
      : value,
  )
  @IsArray()
  @IsString({ each: true })
  @MaxLength(32, { each: true })
  @IsOptional()
  paymentProviders?: string[];

  @ApiPropertyOptional({
    example: false,
    description: 'Set false to pause checkout, true to reopen',
  })
  @IsBoolean()
  @IsOptional()
  checkoutEnabled?: boolean;

  @ApiPropertyOptional({
    example: false,
    description: 'Set false for pickup-only checkout',
  })
  @IsBoolean()
  @IsOptional()
  deliveryEnabled?: boolean;

  @ApiPropertyOptional({
    example: false,
    description: 'Set false to let unverified emails check out',
  })
  @IsBoolean()
  @IsOptional()
  requireEmailVerification?: boolean;

  @ApiPropertyOptional({
    example: false,
    description:
      'Set false to hide manual transfer; at least one method stays on',
  })
  @IsBoolean()
  @IsOptional()
  manualEnabled?: boolean;

  @ApiPropertyOptional({
    example: 'BCA',
    description: 'Transfer destination bank; empty clears it',
  })
  @IsString()
  @MaxLength(80)
  @IsOptional()
  manualBankName?: string;

  @ApiPropertyOptional({
    example: '8212345678',
    description: 'Transfer destination account number; empty clears it',
  })
  @IsString()
  @MaxLength(64)
  @IsOptional()
  manualAccountNumber?: string;

  @ApiPropertyOptional({
    example: 'FT UNESA Store',
    description: 'Transfer destination account holder; empty clears it',
  })
  @IsString()
  @MaxLength(120)
  @IsOptional()
  manualAccountName?: string;

  @ApiPropertyOptional({
    example: 'Gedung A1 Fakultas Teknik UNESA, Ketintang, Surabaya',
    description: 'Where buyers collect pickup orders; empty clears it',
  })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  pickupLocation?: string;

  @ApiPropertyOptional({
    example: 'Senin-Jumat 08.00-16.00 WIB',
    description: 'When the pickup counter is open; empty clears it',
  })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  pickupHours?: string;
}
