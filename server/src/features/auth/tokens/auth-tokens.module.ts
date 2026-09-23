import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseModule } from '@/platform/database/database.module.js';
import { JwtModule } from '@nestjs/jwt';
import { parseTtlSeconds } from '@/platform/config/ttl.js';
import { TokenService } from './token.service.js';

/**
 * Token issuing is its own one-way edge in the module graph: auth, users and
 * any future feature may depend on it, and it depends on nothing but JWT
 * configuration. It holds no cycle guard because it participates in none.
 */
@Module({
  imports: [
    DatabaseModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          expiresIn: parseTtlSeconds(
            config.getOrThrow<string>('JWT_ACCESS_TTL'),
          ),
        },
      }),
    }),
  ],
  providers: [TokenService],
  exports: [TokenService],
})
export class AuthTokensModule {}
