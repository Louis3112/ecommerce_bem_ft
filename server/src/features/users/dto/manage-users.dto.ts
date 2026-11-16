import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { PaginationQueryDto } from '@/shared/pagination/pagination.dto.js';
import type { UserRole } from '@/platform/database/schema/users.js';

/** The API can demote and promote admins, never mint a super admin (D1). */
export class UpdateUserRoleDto {
  @ApiProperty({ enum: ['customer', 'admin'], example: 'admin' })
  @IsEnum(['customer', 'admin'] as const)
  role: 'customer' | 'admin';
}

export class ManagedUserDto {
  @ApiProperty({ example: '5f1c0b7e-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  id: string;

  @ApiProperty({ example: 'buyer@example.com' })
  email: string;

  @ApiProperty({ example: 'Ayu Pratiwi' })
  name: string;

  @ApiProperty({
    enum: ['customer', 'admin', 'super_admin'],
    example: 'customer',
  })
  role: UserRole;

  @ApiProperty({
    description: 'Null while the account can sign in',
    example: '2026-02-14T09:30:00.000Z',
    nullable: true,
  })
  disabledAt: string | null;

  @ApiProperty({ example: '2026-02-14T09:30:00.000Z' })
  createdAt: string;

  @ApiProperty({
    example: false,
    description: 'True once the owner clicks the verification link',
  })
  emailVerified: boolean;
}

/** Used anywhere a route only needs a valid account id. */
export class UserIdParam {
  @ApiProperty({ example: '5f1c0b7e-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  @IsUUID()
  id: string;
}

export class ManagedUserListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Matches email or name', example: 'ayu' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ enum: ['customer', 'admin', 'super_admin'] })
  @IsEnum(['customer', 'admin', 'super_admin'] as const)
  @IsOptional()
  role?: UserRole;

  @ApiPropertyOptional({
    description: 'Disabled accounts are hidden by default',
    example: false,
    default: false,
  })
  @Type(() => Boolean)
  @IsBoolean()
  @IsOptional()
  includeDisabled?: boolean;
}
