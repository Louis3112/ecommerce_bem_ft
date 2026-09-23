import { DatabaseModule } from '@/platform/database/database.module.js';
import { SettingsModule } from '@/platform/settings/settings.module.js';
import { Module } from '@nestjs/common';
import { PakasirService } from './pakasir/pakasir.service.js';
import { PaymentRegistry } from './payment-registry.js';

@Module({
  imports: [DatabaseModule, SettingsModule],
  providers: [PakasirService, PaymentRegistry],
  exports: [PakasirService, PaymentRegistry],
})
export class PaymentsModule {}
