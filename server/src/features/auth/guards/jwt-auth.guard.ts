import type { ExecutionContext } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { ApiException } from '@/shared/http/exception.js';
import type { UserRow } from '@/platform/database/schema/users.js';
import { IS_PUBLIC_KEY } from '@/shared/auth/auth.decorators.js';

/**
 * Registered globally, so every route needs a valid access token unless it is
 * marked `@Public()`. Fail closed is the point: forgetting a decorator on a new
 * controller locks it rather than exposing it.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  override canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }

  override handleRequest<TUser = UserRow>(
    err: unknown,
    user: TUser | false,
  ): TUser {
    if (err || !user) {
      throw ApiException.unauthorized('A valid access token is required');
    }

    return user;
  }
}
