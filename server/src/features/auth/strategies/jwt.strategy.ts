import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ApiException } from '@/shared/http/exception.js';
import { toAuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import { UsersService } from '@/features/users/users.service.js';

export interface AccessTokenPayload {
  sub?: unknown;
}

/**
 * Reads the account from the database on every request rather than trusting
 * claims, so a role change or a deleted account takes effect immediately.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly users: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: AccessTokenPayload): Promise<AuthenticatedUser> {
    if (typeof payload.sub !== 'string') {
      throw ApiException.unauthorized('A valid access token is required');
    }

    const user = await this.users.findById(payload.sub);

    if (!user) {
      throw ApiException.unauthorized('This account no longer exists');
    }

    if (user.disabledAt !== null) {
      throw ApiException.unauthorized('This account has been disabled');
    }

    return toAuthenticatedUser(user);
  }
}
