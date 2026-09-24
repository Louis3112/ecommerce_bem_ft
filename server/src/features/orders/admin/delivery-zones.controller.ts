import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiNoContentResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import {
  CreateDeliveryZoneDto,
  DeliveryZoneDto,
  UpdateDeliveryZoneDto,
} from '../dto/delivery-zone.dto.js';
import { DeliveryZonesService } from '../delivery-zones.service.js';
import { UuidParam } from '@/shared/http/uuid-param.dto.js';

@ApiTags('admin')
@Roles('admin')
@Controller('admin/delivery-zones')
export class AdminDeliveryZonesController {
  constructor(private readonly zones: DeliveryZonesService) {}

  @Get()
  @ApiOperation({ summary: 'Every delivery zone, including the inactive ones' })
  @ApiDataResponse(DeliveryZoneDto, { description: 'Zones', isArray: true })
  @ApiStandardErrors()
  list(): Promise<DeliveryZoneDto[]> {
    return this.zones.listAll();
  }

  @Post()
  @ApiOperation({ summary: 'Add a delivery zone' })
  @ApiDataResponse(DeliveryZoneDto, {
    status: HttpStatus.CREATED,
    description: 'Zone created',
  })
  @ApiStandardErrors()
  create(@Body() body: CreateDeliveryZoneDto): Promise<DeliveryZoneDto> {
    return this.zones.create(body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Change a zone fee, name or availability' })
  @ApiDataResponse(DeliveryZoneDto, { description: 'Zone updated' })
  @ApiStandardErrors()
  update(
    @Param() params: UuidParam,
    @Body() body: UpdateDeliveryZoneDto,
  ): Promise<DeliveryZoneDto> {
    return this.zones.update(params.id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a zone',
    description:
      'Past orders keep the zone name and fee they were placed with.',
  })
  @ApiNoContentResponse('Zone deleted, no body is sent')
  @ApiStandardErrors()
  remove(@Param() params: UuidParam): Promise<void> {
    return this.zones.remove(params.id);
  }
}
