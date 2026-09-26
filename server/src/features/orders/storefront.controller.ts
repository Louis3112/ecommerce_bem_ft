import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { SettingsService } from '@/platform/settings/settings.service.js';
import { Public } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';

export class StoreStatusDto {
  @ApiProperty({
    example: true,
    description: 'False hides the delivery option, checkout is pickup-only',
  })
  deliveryEnabled: boolean;

  @ApiProperty({
    example: true,
    description: 'False lets unverified emails check out',
  })
  requireEmailVerification: boolean;
}

@ApiTags('store')
@Controller('store')
export class StorefrontController {
  constructor(private readonly settings: SettingsService) {}

  @Get('status')
  @Public()
  @ApiOperation({ summary: 'Public store flags checkout needs' })
  @ApiDataResponse(StoreStatusDto, { description: 'Current flags' })
  @ApiStandardErrors()
  async status(): Promise<StoreStatusDto> {
    return {
      deliveryEnabled: await this.settings.deliveryEnabled(),
      requireEmailVerification: await this.settings.requireEmailVerification(),
    };
  }
}
