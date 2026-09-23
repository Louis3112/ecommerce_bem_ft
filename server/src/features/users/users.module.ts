import { Module } from '@nestjs/common';
import { DatabaseModule } from '@/platform/database/database.module.js';
import { AuthTokensModule } from '@/features/auth/tokens/auth-tokens.module.js';
import { AdminUsersController } from './admin/users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [DatabaseModule, AuthTokensModule],
  controllers: [AdminUsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
