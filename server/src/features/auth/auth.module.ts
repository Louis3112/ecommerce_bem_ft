import { DatabaseModule } from '@/platform/database/database.module.js';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { PassportModule } from '@nestjs/passport';
import type { ThrottlerModuleOptions } from '@nestjs/throttler';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AuthTokensModule } from './tokens/auth-tokens.module.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { UsersModule } from '@/features/users/users.module.js';
import { NotificationsModule } from '@/platform/notifications/notifications.module.js';
import { SettingsModule } from '@/platform/settings/settings.module.js';
import { AuthNotificationsService } from './auth-notifications.service.js';

@Module({
  imports: [
    AuthTokensModule,
    DatabaseModule,
    NotificationsModule,
    SettingsModule,
    UsersModule,
    PassportModule,
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService): ThrottlerModuleOptions => [
        {
          ttl: 60_000,
          limit: 20,
          skipIf: () => config.get<string>('NODE_ENV') === 'test',
        },
      ],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthNotificationsService,
    AuthService,
    JwtStrategy,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AuthService],
})
export class AuthModule {}
