import { DatabaseModule } from '@/platform/database/database.module.js';
import { SettingsModule } from '@/platform/settings/settings.module.js';
import { Module } from '@nestjs/common';
import { PaymentRegistry } from './payment-registry.js';

@Module({
  imports: [DatabaseModule, SettingsModule],
  providers: [PaymentRegistry],
  exports: [PaymentRegistry],
})
export class PaymentsModule { }
