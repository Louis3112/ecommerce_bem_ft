import { AppModule } from '@/app.module.js';
import { configureApp } from '@/app.setup.js';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { cartItems } from '@/platform/database/schema/cart-items.js';
import { vouchers } from '@/platform/database/schema/vouchers.js';
import { emailVerificationTokens } from '@/platform/database/schema/email-verification-tokens.js';
import { idempotencyKeys } from '@/platform/database/schema/idempotency-keys.js';
import { passwordResetTokens } from '@/platform/database/schema/password-reset-tokens.js';
import { settings } from '@/platform/database/schema/settings.js';
import { carts } from '@/platform/database/schema/carts.js';
import { categories } from '@/platform/database/schema/categories.js';
import { deliveryZones } from '@/platform/database/schema/delivery-zones.js';
import { orderItems } from '@/platform/database/schema/order-items.js';
import { orders } from '@/platform/database/schema/orders.js';
import { productImages } from '@/platform/database/schema/product-images.js';
import { productVariants } from '@/platform/database/schema/product-variants.js';
import { products } from '@/platform/database/schema/products.js';
import { refreshTokens } from '@/platform/database/schema/refresh-tokens.js';
import { users } from '@/platform/database/schema/users.js';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { Server as HttpServer } from 'node:http';

export interface TestApp {
  app: INestApplication;
  db: Database;
  server: () => HttpServer;
}

export const testApp = {} as TestApp;

export async function createTestApp(): Promise<TestApp> {
  if (testApp.app) {
    await testApp.app.close();
  }

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  Object.assign(testApp, {
    app,
    db: app.get<Database>(DATABASE),
    server: () => app.getHttpServer() as HttpServer,
  });

  return testApp;
}

export async function closeTestApp(): Promise<void> {
  await testApp.app.close();
}

export async function clearDatabase(db: Database): Promise<void> {
  await db.execute(
    sql`truncate table ${orderItems}, ${orders}, ${deliveryZones}, ${cartItems}, ${carts}, ${productImages}, ${productVariants}, ${products}, ${categories}, ${emailVerificationTokens}, ${idempotencyKeys}, ${passwordResetTokens}, ${settings}, ${refreshTokens}, ${users}, ${vouchers} restart identity cascade`,
  );
}
