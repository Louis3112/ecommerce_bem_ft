import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import { ApiException } from '@/shared/http/exception.js';
import type { UserRow } from '@/platform/database/schema/users.js';
import { AuthService } from '@/features/auth/auth.service.js';
import { Public } from '@/shared/auth/auth.decorators.js';

@ApiTags('auth')
@Controller('auth/google')
export class GoogleAuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @Public()
  @UseGuards(AuthGuard('google'))
  @ApiOperation({
    summary: 'Start Google login',
    description:
      'Redirects the browser to Google. Callback is /auth/google/callback.',
  })
  start(): void {}

  @Get('callback')
  @Public()
  @UseGuards(AuthGuard('google'))
  @ApiOperation({
    summary: 'Google callback',
    description:
      'Signs the account in and redirects to the first CORS origin with the tokens in the URL fragment. A fragment is not sent to any server, but it does stay in browser history, so a client that wants to avoid that should exchange a one time code instead.',
  })
  async callback(
    @Req() request: Request & { user?: UserRow },
    @Res() response: Response,
  ): Promise<void> {
    if (!request.user) {
      throw ApiException.unauthorized(
        'Google login did not identify an account',
      );
    }

    const session = await this.auth.issueSession(request.user);
    const target = new URL(this.frontendOrigin());

    target.hash = new URLSearchParams({
      accessToken: session.tokens.accessToken,
      refreshToken: session.tokens.refreshToken,
    }).toString();

    response.redirect(target.toString());
  }

  private frontendOrigin(): string {
    const origin = (this.config.get<string>('CORS_ORIGINS') ?? '')
      .split(',')
      .map((entry) => entry.trim())
      .find((entry) => entry !== '');

    if (origin === undefined) {
      throw ApiException.badRequest(
        'CORS_ORIGINS is empty, so there is nowhere to send the browser back to',
      );
    }

    return origin;
  }
}
