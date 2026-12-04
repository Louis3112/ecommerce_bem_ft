import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiException } from '@/shared/http/exception.js';
import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import { ROLES_KEY } from '@/shared/auth/auth.decorators.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<
      AuthenticatedUser['role'][] | undefined
    >(ROLES_KEY, [context.getHandler(), context.getClass()]);

    if (required === undefined || required.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const role = request.user?.role;

    if (role === undefined) {
      throw ApiException.unauthorized('A valid access token is required');
    }

    const allowed =
      required.includes(role) ||
      (role === 'super_admin' && required.includes('admin'));

    if (!allowed) {
      throw ApiException.forbidden(`Requires role: ${required.join(' or ')}`);
    }

    return true;
  }
}
