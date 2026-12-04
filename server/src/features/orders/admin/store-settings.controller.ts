import { randomUUID } from 'node:crypto';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { Roles } from '@/shared/auth/auth.decorators.js';
import { ApiException } from '@/shared/http/exception.js';
import {
  ApiDataResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import { PaymentRegistry } from '@/platform/payments/payment-registry.js';
import { SettingsService } from '@/platform/settings/settings.service.js';
import type { FileStorage } from '@/platform/storage/file-storage.interface.js';
import { FILE_STORAGE } from '@/platform/storage/file-storage.interface.js';
import {
  ALLOWED_IMAGE_TYPES,
  isAllowedImageType,
  MAX_IMAGE_BYTES,
  qrisKey,
} from '@/platform/storage/image-upload.js';
import {
  StoreSettingsDto,
  UpdateStoreSettingsDto,
} from '../dto/store-settings.dto.js';

@ApiTags('admin')
@Roles('admin')
@Controller('admin/settings')
export class StoreSettingsController {
  private readonly logger = new Logger(StoreSettingsController.name);

  constructor(
    private readonly settings: SettingsService,
    private readonly registry: PaymentRegistry,
    @Inject(FILE_STORAGE) private readonly storage: FileStorage,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Effective store settings, with env fallbacks' })
  @ApiDataResponse(StoreSettingsDto, { description: 'Current settings' })
  @ApiStandardErrors()
  async get(): Promise<StoreSettingsDto> {
    const values = await this.settings.all();
    const bank = await this.settings.manualBank();
    const qris = await this.settings.manualQris();
    const pickup = await this.settings.pickupInfo();

    return {
      unpaidOrderTtlHours: values.unpaid_order_ttl_hours,
      passwordResetTtlMinutes: values.password_reset_ttl_minutes,
      paymentProviders: await this.registry.enabled(),
      checkoutEnabled: await this.settings.checkoutEnabled(),
      deliveryEnabled: await this.settings.deliveryEnabled(),
      requireEmailVerification: await this.settings.requireEmailVerification(),
      manualEnabled: await this.settings.manualEnabled(),
      manualBankName: bank?.bankName ?? null,
      manualAccountNumber: bank?.accountNumber ?? null,
      manualAccountName: bank?.accountName ?? null,
      manualQrisUrl: qris?.url ?? null,
      pickupLocation: pickup.location,
      pickupHours: pickup.hours,
    };
  }

  @Patch()
  @ApiOperation({
    summary: 'Change the store settings',
    description:
      'Partial: only the fields sent are written. The next sweep and the next reset link use the new values.',
  })
  @ApiDataResponse(StoreSettingsDto, { description: 'Updated settings' })
  @ApiStandardErrors()
  async update(
    @Body() body: UpdateStoreSettingsDto,
  ): Promise<StoreSettingsDto> {
    await this.settings.updateFrom(body, this.registry);
    this.logger.log(`Settings changed: ${Object.keys(body).join(', ')}`);

    return this.get();
  }

  @Post('qris')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (isAllowedImageType(file.mimetype)) {
          callback(null, true);
          return;
        }

        callback(
          ApiException.unsupportedMediaType(
            `Allowed image types: ${Object.keys(ALLOWED_IMAGE_TYPES).join(', ')}`,
          ),
          false,
        );
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary: 'Upload or replace the static QRIS payment image',
    description:
      'Stored raw (no lossy recompression) so QR codes remain crisp and scannable. Replaces any previous QRIS file.',
  })
  @ApiDataResponse(StoreSettingsDto, {
    status: HttpStatus.CREATED,
    description: 'QRIS uploaded',
  })
  @ApiStandardErrors([
    HttpStatus.PAYLOAD_TOO_LARGE,
    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
  ])
  async uploadQris(
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<StoreSettingsDto> {
    if (!file) {
      throw ApiException.badRequest(
        'Attach the QRIS image as a multipart field named `file`',
      );
    }

    const previous = await this.settings.manualQris();
    const key = qrisKey(file.mimetype, randomUUID());
    const stored = await this.storage.put({
      key,
      body: file.buffer,
      contentType: file.mimetype,
    });

    await this.settings.setManualQris(stored.url, stored.key);

    if (previous?.storageKey && previous.storageKey !== stored.key) {
      await this.storage.remove(previous.storageKey);
    }

    this.logger.log(`Manual QRIS image updated (${stored.key})`);

    return this.get();
  }

  @Delete('qris')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove the static QRIS payment image' })
  @ApiDataResponse(StoreSettingsDto, { description: 'QRIS removed' })
  @ApiStandardErrors()
  async deleteQris(): Promise<StoreSettingsDto> {
    const previousKey = await this.settings.clearManualQris();

    if (previousKey) {
      await this.storage.remove(previousKey);
    }

    this.logger.log('Manual QRIS image removed');

    return this.get();
  }
}
