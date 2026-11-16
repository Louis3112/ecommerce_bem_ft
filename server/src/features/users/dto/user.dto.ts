import { ApiProperty } from '@nestjs/swagger';
import type { UserRow } from '@/platform/database/schema/users.js';
import type { UserRole } from '@/platform/database/schema/users.js';

export class UserDto {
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
    example: false,
    description: 'True once the owner clicks the verification link',
  })
  emailVerified: boolean;

  @ApiProperty({ example: '2026-02-14T09:30:00.000Z' })
  createdAt: string;
}

/**
 * Totally public on purpose: the only secret it mentions is named, never
 * included. Response mapping lives on the aggregate because account-to-wire
 * shape is an account concern.
 */
export function toUserDto(user: UserRow): UserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    emailVerified: user.emailVerifiedAt !== null,
    createdAt: user.createdAt.toISOString(),
  };
}
