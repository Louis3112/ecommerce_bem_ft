import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FILE_STORAGE } from './file-storage.interface.js';
import type { FileStorage } from './file-storage.interface.js';
import { LocalFileStorage } from './local-file-storage.js';
import {
  DEFAULT_PUBLIC_UPLOAD_URL,
  DEFAULT_UPLOAD_DIR,
  STORAGE_DRIVERS,
  StorageDriver,
} from '@/platform/config/storage.config.js';

/**
 * Picks the storage implementation from `STORAGE_DRIVER`. Adding S3 compatible
 * storage later is a new class implementing `FileStorage` plus a case here; no
 * caller changes, because everything injects `FILE_STORAGE`.
 */
@Module({
  providers: [
    {
      provide: FILE_STORAGE,
      inject: [ConfigService],
      useFactory: (config: ConfigService): FileStorage => {
        const driver =
          config.get<string>('STORAGE_DRIVER') ?? StorageDriver.Local;

        switch (driver) {
          case StorageDriver.Local:
            return new LocalFileStorage(
              config.get<string>('STORAGE_LOCAL_DIR') ?? DEFAULT_UPLOAD_DIR,
              config.get<string>('STORAGE_PUBLIC_URL') ??
                DEFAULT_PUBLIC_UPLOAD_URL,
            );
          default:
            throw new Error(
              `Unknown STORAGE_DRIVER "${driver}". Known drivers: ${STORAGE_DRIVERS.join(', ')}`,
            );
        }
      },
    },
  ],
  exports: [FILE_STORAGE],
})
export class StorageModule {}
