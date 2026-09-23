import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { validateEnvironment } from './platform/config/env.validation.js';
import { DatabaseModule } from './platform/database/database.module.js';
import { HealthModule } from './platform/health/health.module.js';
import { AuthModule } from './features/auth/auth.module.js';
import { GoogleAuthModule } from './features/auth/google/google.module.js';
import { CartModule } from './features/cart/cart.module.js';
import { CatalogModule } from './features/catalog/catalog.module.js';
import { OrdersModule } from './features/orders/orders.module.js';
import { UsersModule } from './features/users/users.module.js';

const googleConfigured = (process.env.GOOGLE_CLIENT_ID ?? '') !== '';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    HealthModule,
    AuthModule,
    CartModule,
    CatalogModule,
    OrdersModule,
    UsersModule,
    ...(googleConfigured ? [GoogleAuthModule] : []),
  ],
})
export class AppModule {}
