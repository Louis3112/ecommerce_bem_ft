import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import { DeliveryZonesService } from './delivery-zones.service.js';
import { DeliveryZoneDto } from './dto/delivery-zone.dto.js';

@ApiTags('delivery-zones')
@Controller('delivery-zones')
export class DeliveryZonesController {
  constructor(private readonly zones: DeliveryZonesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Active delivery zones and their fees' })
  @ApiDataResponse(DeliveryZoneDto, {
    description: 'Active zones, cheapest first by sort order',
    isArray: true,
  })
  @ApiStandardErrors()
  list(): Promise<DeliveryZoneDto[]> {
    return this.zones.listActive();
  }
}
