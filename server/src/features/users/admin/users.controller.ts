import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import { CurrentUser } from '@/shared/auth/current-user.decorator.js';
import { Roles } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import type { PaginatedData } from '@/shared/pagination/pagination.dto.js';
import { paginate } from '@/shared/pagination/pagination.dto.js';
import type { UserRow } from '@/platform/database/schema/users.js';
import { ApiException } from '@/shared/http/exception.js';
import {
  ManagedUserDto,
  ManagedUserListQueryDto,
  UpdateUserRoleDto,
  UserIdParam,
} from '../dto/manage-users.dto.js';
import { toUserDto } from '../dto/user.dto.js';
import { UsersService } from '../users.service.js';
import { TokenService } from '@/features/auth/tokens/token.service.js';

/**
 * D2: super-admin accounts are only changed by hand in the database, so every
 * management action refuses one as its target. Self-action has its own guard.
 */
async function requireManageableTarget(
  users: UsersService,
  id: string,
  action: string,
): Promise<void> {
  const target = await users.findById(id);

  if (!target) {
    throw ApiException.notFound(`No account with the id ${id}`);
  }

  if (target.role === 'super_admin') {
    throw ApiException.forbidden(`A super_admin account cannot be ${action}`);
  }
}

/** The public shape plus the one admin-only field. */
function toManagedUserDto(user: UserRow): ManagedUserDto {
  const publicUser = toUserDto(user);
  const { id, email, name, role, emailVerified, createdAt } = publicUser;

  return {
    id,
    email,
    name,
    role,
    emailVerified,
    createdAt,
    disabledAt: user.disabledAt?.toISOString() ?? null,
  };
}

@ApiTags('admin')
@Roles('admin')
@Controller('admin/users')
export class AdminUsersController {
  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Every account, newest first' })
  @ApiPaginatedResponse(ManagedUserDto)
  @ApiStandardErrors()
  async listAdminUsers(
    @Query() query: ManagedUserListQueryDto,
  ): Promise<PaginatedData<ManagedUserDto>> {
    const { items, total } = await this.users.list({
      page: query.page,
      perPage: query.perPage,
      search: query.search,
      role: query.role,
      includeDisabled: query.includeDisabled ?? false,
    });

    return paginate(items.map(toManagedUserDto), total, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One account by id' })
  @ApiDataResponse(ManagedUserDto)
  @ApiStandardErrors()
  async getAdminUser(@Param() params: UserIdParam): Promise<ManagedUserDto> {
    const user = await this.users.findById(params.id);

    if (!user) {
      throw ApiException.notFound(`No account with the id ${params.id}`);
    }

    return toManagedUserDto(user);
  }

  @Patch(':id/role')
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Promote or demote an account',
    description:
      'The new role applies on the next request, because every access token is re-checked against the database.',
  })
  @ApiDataResponse(ManagedUserDto)
  @ApiStandardErrors()
  async setAdminUserRole(
    @Param() params: UserIdParam,
    @Body() body: UpdateUserRoleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ManagedUserDto> {
    if (params.id === actor.id) {
      throw ApiException.badRequest('You cannot change your own role');
    }

    await requireManageableTarget(this.users, params.id, 'reassigned');

    return toManagedUserDto(await this.users.setRole(params.id, body.role));
  }

  @Post(':id/disable')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Disable an account and end all of its sessions',
    description:
      'Access tokens stop working on the next request because the strategy checks the flag. Refresh tokens are revoked here, so no new access token can be minted either.',
  })
  @ApiDataResponse(ManagedUserDto)
  @ApiStandardErrors()
  async disableAdminUser(
    @Param() params: UserIdParam,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ManagedUserDto> {
    if (params.id === actor.id) {
      throw ApiException.badRequest('You cannot disable your own account');
    }

    await requireManageableTarget(this.users, params.id, 'disabled');

    const disabled = await this.users.disable(params.id);

    await this.tokens.revokeAllForUser(disabled.id);

    return toManagedUserDto(disabled);
  }

  @Post(':id/enable')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Re-enable a disabled account' })
  @ApiDataResponse(ManagedUserDto)
  @ApiStandardErrors()
  async enableAdminUser(
    @Param() params: UserIdParam,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ManagedUserDto> {
    if (params.id === actor.id) {
      throw ApiException.badRequest('Your account is not disabled');
    }

    await requireManageableTarget(this.users, params.id, 'enabled');

    return toManagedUserDto(await this.users.enable(params.id));
  }

  @Delete(':id')
  @Roles('super_admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an account and end all of its sessions',
    description:
      'Hard delete: the row, sessions and cart go away, order snapshots stay. Disable instead when reversibility matters.',
  })
  @ApiStandardErrors()
  async deleteAdminUser(
    @Param() params: UserIdParam,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    if (params.id === actor.id) {
      throw ApiException.badRequest('You cannot delete your own account');
    }

    await requireManageableTarget(this.users, params.id, 'deleted');

    await this.tokens.revokeAllForUser(params.id);
    await this.users.remove(params.id);
  }
}
