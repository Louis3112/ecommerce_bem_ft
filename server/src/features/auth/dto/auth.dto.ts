import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { UserDto } from '@/features/users/dto/user.dto.js';

const normalizeEmail = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @ApiProperty({ example: 'buyer@example.com' })
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Ayu Pratiwi', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @ApiProperty({
    description:
      'At least 8 characters. Length is required, character classes are not.',
    example: 'correct horse battery',
    minLength: 8,
    maxLength: 128,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;
}

export class LoginDto {
  @ApiProperty({ example: 'buyer@example.com' })
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'correct horse battery' })
  @IsString()
  @MinLength(1)
  password: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'buyer@example.com' })
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({
    example: 'GPmI4ws5dtaQxM4Al5Ytd0_PbgRcVoefNKRlPPSAnEE',
    description: 'The single use token from the reset link',
  })
  @IsString()
  @MinLength(1)
  token: string;

  @ApiProperty({ example: 'brand new password', minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword: string;
}

export class ForgotPasswordResponseDto {
  @ApiProperty({
    example: 'If the address is registered, a reset link is on its way',
  })
  message: string;
}

export const ForgotPasswordResponse: ForgotPasswordResponseDto = {
  message: 'If the address is registered, a reset link is on its way',
};

export class PasswordResetAcceptedDto {
  @ApiProperty({ example: 'Password changed, all sessions were ended' })
  message: string;
}

export const PasswordResetAccepted: PasswordResetAcceptedDto = {
  message: 'Password changed, all sessions were ended',
};

export class VerifyEmailDto {
  @ApiProperty({
    example: 'X-NiQejFoWsLNS20hPBmo4CzSD_QPzdNgI64nczyaaI',
    description: 'The single use token from the verification link',
  })
  @IsString()
  @MinLength(1)
  token: string;
}

export class EmailVerifiedDto {
  @ApiProperty({ example: 'Email verified, checkout is now open' })
  message: string;
}

export const EmailVerified: EmailVerifiedDto = {
  message: 'Email verified, checkout is now open',
};

export class ResendVerificationResponseDto {
  @ApiProperty({
    example: 'If the address needs verification, a link is on its way',
  })
  message: string;
}

export const ResendVerificationResponse: ResendVerificationResponseDto = {
  message: 'If the address needs verification, a link is on its way',
};

export class RefreshDto {
  @ApiProperty({
    example: 'rT8f2kQ9mZx4vB7nC1dE5fG6hJ8kL0mN2pQ4sT6uV8wX0yZ12ab34cd56ef',
    description: 'The refresh token from a previous session response',
  })
  @IsString()
  @MinLength(1)
  refreshToken: string;
}

export class AuthTokensDto {
  @ApiProperty({
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwNWYxYzBiNy0yZjRhLTRiOGUtOWMxZC03YTNlNWYyYjhjNDAiLCJpYXQiOjE3MjAwMDAwMDAsImV4cCI6MTcyMDAwMDkwMH0.fake-signature-for-docs-only',
    description:
      'Send as `Authorization: Bearer <token>`. Read the `exp` claim to know when to refresh.',
  })
  accessToken: string;

  @ApiProperty({
    example: 'rT8f2kQ9mZx4vB7nC1dE5fG6hJ8kL0mN2pQ4sT6uV8wX0yZ12ab34cd56ef',
    description:
      'Single use: refreshing rotates it and invalidates the old one',
  })
  refreshToken: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: string;
}

export class AuthSessionDto {
  @ApiProperty({ type: () => UserDto })
  user: UserDto;

  @ApiProperty({ type: () => AuthTokensDto })
  tokens: AuthTokensDto;
}

export class AuthProvidersDto {
  @ApiProperty({
    description: 'Email and password login is always available',
    example: true,
  })
  password: boolean;

  @ApiProperty({
    description:
      'True only when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are configured',
    example: false,
  })
  google: boolean;

  @ApiPropertyOptional({
    description:
      'Where the browser is sent to start Google login, when it is enabled',
    example: '/auth/google',
  })
  googleLoginUrl?: string;
}
