import { Module } from '@nestjs/common';
import { DatabaseModule } from '@/platform/database/database.module.js';
import { SettingsService } from './settings.service.js';

/**
 * Generic knobs, no domain knowledge. Features inject `SettingsService` to
 * read TTLs and raw free-form keys; the meaning of each key lives with its
 * reader, never here.
 */
@Module({
  imports: [DatabaseModule],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
