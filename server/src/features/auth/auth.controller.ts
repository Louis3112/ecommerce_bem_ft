import { UserDto, toUserDto } from '@/features/users/dto/user.dto.js';
import { Public } from '@/shared/auth/auth.decorators.js';
import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import { CurrentUser } from '@/shared/auth/current-user.decorator.js';
import {
  ApiDataResponse,
  ApiNoContentResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import {
  AuthProvidersDto,
  AuthSessionDto,
  EmailVerified,
  EmailVerifiedDto,
  ForgotPasswordDto,
  ForgotPasswordResponse,
  ForgotPasswordResponseDto,
  LoginDto,
  PasswordResetAccepted,
  PasswordResetAcceptedDto,
  RefreshDto,
  RegisterDto,
  ResendVerificationResponse,
  ResendVerificationResponseDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/auth.dto.js';

@ApiTags('auth')
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Create an account and start a session' })
  @ApiDataResponse(AuthSessionDto, {
    status: HttpStatus.CREATED,
    description: 'Account created and signed in',
  })
  @ApiStandardErrors()
  register(@Body() body: RegisterDto): Promise<AuthSessionDto> {
    return this.auth.register(body);
  }

  @Post('login')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Exchange email and password for a session' })
  @ApiDataResponse(AuthSessionDto, { description: 'Signed in' })
  @ApiStandardErrors()
  login(@Body() body: LoginDto): Promise<AuthSessionDto> {
    return this.auth.login(body);
  }

  @Post('refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Rotate the refresh token for a new session',
    description:
      'The presented token is revoked and replaced. Reusing an already rotated token ends every session of that account.',
  })
  @ApiDataResponse(AuthSessionDto, { description: 'Session rotated' })
  @ApiStandardErrors()
  refresh(@Body() body: RefreshDto): Promise<AuthSessionDto> {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'End one session by revoking its refresh token' })
  @ApiNoContentResponse('Session revoked, no body is sent')
  @ApiStandardErrors()
  logout(@Body() body: RefreshDto): Promise<void> {
    return this.auth.logout(body.refreshToken);
  }

  @Post('password/forgot')
  @Public()
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Email a password reset link',
    description:
      'Always answers the same way, whether the address has an account or not, so the endpoint cannot probe for registered emails.',
  })
  @ApiDataResponse(ForgotPasswordResponseDto, {
    description: 'Accepted; check the inbox if the address is registered',
  })
  @ApiStandardErrors()
  async forgotPassword(
    @Body() body: ForgotPasswordDto,
  ): Promise<ForgotPasswordResponseDto> {
    await this.auth.requestPasswordReset(body.email);

    return ForgotPasswordResponse;
  }

  @Post('password/reset')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Set a new password with a reset token',
    description:
      'The token works once and only inside its window. Setting the password ends every session of that account.',
  })
  @ApiDataResponse(PasswordResetAcceptedDto, {
    description: 'Password changed',
  })
  @ApiStandardErrors()
  resetPassword(
    @Body() body: ResetPasswordDto,
  ): Promise<PasswordResetAcceptedDto> {
    return this.auth.resetPassword(body).then(() => PasswordResetAccepted);
  }

  @Post('email/verify')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Verify an email address with the link token',
    description:
      'The token works once and only inside its 24 hour window. Unknown, used and expired links share one answer.',
  })
  @ApiDataResponse(EmailVerifiedDto, { description: 'Email verified' })
  @ApiStandardErrors()
  verifyEmail(@Body() body: VerifyEmailDto): Promise<EmailVerifiedDto> {
    return this.auth.verifyEmail(body.token).then(() => EmailVerified);
  }

  @Post('email/resend')
  @Public()
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Re-send the verification mail',
    description:
      'Always answers the same way, whether the address needs verification or not, so the endpoint cannot probe for registered emails.',
  })
  @ApiDataResponse(ResendVerificationResponseDto, {
    description: 'Accepted; check the inbox if the address needs verification',
  })
  @ApiStandardErrors()
  async resendVerification(
    @Body() body: ForgotPasswordDto,
  ): Promise<ResendVerificationResponseDto> {
    await this.auth.resendVerification(body.email);

    return ResendVerificationResponse;
  }

  @Get('me')
  @ApiOperation({ summary: 'The signed in account' })
  @ApiDataResponse(UserDto, { description: 'Current account' })
  @ApiStandardErrors()
  async me(@CurrentUser() user: AuthenticatedUser): Promise<UserDto> {
    return toUserDto(await this.auth.profile(user.id));
  }

  @Get('providers')
  @Public()
  @ApiOperation({
    summary: 'Which login methods are available',
    description:
      'Read by the client to decide whether to render a Google button.',
  })
  @ApiDataResponse(AuthProvidersDto, { description: 'Enabled providers' })
  @ApiStandardErrors()
  providers(): AuthProvidersDto {
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID');
    const google = typeof clientId === 'string' && clientId !== '';

    if (!google) {
      return { password: true, google: false };
    }

    return { password: true, google: true, googleLoginUrl: '/auth/google' };
  }
}
