import { Module } from '@nestjs/common';
import { DatabaseModule } from '@/platform/database/database.module.js';
import { NotificationsModule } from '@/platform/notifications/notifications.module.js';
import { PaymentsModule } from '@/platform/payments/payments.module.js';
import { SettingsModule } from '@/platform/settings/settings.module.js';
import { StorageModule } from '@/platform/storage/storage.module.js';
import { AdminDeliveryZonesController } from './admin/delivery-zones.controller.js';
import { AdminOrdersController } from './admin/orders.controller.js';
import { OrdersAdminService } from './admin/orders.service.js';
import { StoreSettingsController as AdminStoreSettingsController } from './admin/store-settings.controller.js';
import { DeliveryZonesController } from './delivery-zones.controller.js';
import { DeliveryZonesService } from './delivery-zones.service.js';
import { OrdersController } from './orders.controller.js';
import { PaymentsController } from './payments.controller.js';
import { StorefrontController } from './storefront.controller.js';
import { PakasirWebhookController } from './admin/pakasir-webhook.controller.js';
import { OrderNotificationsService } from './order-notifications.service.js';
import { OrdersService } from './orders.service.js';
import { OrderExpiryService } from './order-expiry.service.js';
import { VouchersController } from './admin/vouchers.controller.js';
import { VouchersService } from './vouchers.service.js';
import { UsersModule } from '@/features/users/users.module.js';

@Module({
  imports: [
    DatabaseModule,
    NotificationsModule,
    PaymentsModule,
    SettingsModule,
    StorageModule,
    UsersModule,
  ],
  controllers: [
    AdminDeliveryZonesController,
    AdminOrdersController,
    AdminStoreSettingsController,
    DeliveryZonesController,
    OrdersController,
    PaymentsController,
    StorefrontController,
    PakasirWebhookController,
    VouchersController,
  ],
  providers: [
    DeliveryZonesService,
    OrderExpiryService,
    OrderNotificationsService,
    OrdersAdminService,
    OrdersService,
    VouchersService,
  ],
})
export class OrdersModule {}
