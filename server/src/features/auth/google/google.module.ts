import { Module } from '@nestjs/common';
import { AuthModule } from '@/features/auth/auth.module.js';
import { UsersModule } from '@/features/users/users.module.js';
import { GoogleAuthController } from './google.controller.js';
import { GoogleStrategy } from './google.strategy.js';

/**
 * Registered by AppModule only when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET
 * are both set, because the strategy refuses to construct without them. Without
 * it, `/auth/google` is simply not a route and `/auth/providers` reports
 * `google: false`.
 */
@Module({
  imports: [AuthModule, UsersModule],
  controllers: [GoogleAuthController],
  providers: [GoogleStrategy],
})
export class GoogleAuthModule {}
