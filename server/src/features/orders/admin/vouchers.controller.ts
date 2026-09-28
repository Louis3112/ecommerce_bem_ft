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
import { VouchersService } from '../vouchers.service.js';
import { UuidParam } from '@/shared/http/uuid-param.dto.js';
import {
  CreateVoucherDto,
  UpdateVoucherDto,
  VoucherDto,
} from '../dto/voucher.dto.js';

const toDto = (row: {
  id: string;
  code: string;
  percentOff: number | null;
  amountOff: number | null;
  minSubtotal: number;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
}): VoucherDto => ({ ...row });

@ApiTags('admin')
@Roles('admin')
@Controller('admin/vouchers')
export class VouchersController {
  constructor(private readonly vouchers: VouchersService) {}

  @Get()
  @ApiOperation({ summary: 'Every voucher, oldest first' })
  @ApiDataResponse(VoucherDto, { isArray: true, description: 'Vouchers' })
  @ApiStandardErrors()
  async list(): Promise<VoucherDto[]> {
    return (await this.vouchers.list()).map(toDto);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a voucher',
    description:
      'Exactly one of percentOff or amountOff; the database enforces it.',
  })
  @ApiDataResponse(VoucherDto, { description: 'Voucher created' })
  @ApiStandardErrors()
  async create(@Body() body: CreateVoucherDto): Promise<VoucherDto> {
    const { startsAt, endsAt, ...rest } = body;

    return toDto(
      await this.vouchers.create({
        code: rest.code,
        percentOff: rest.percentOff,
        amountOff: rest.amountOff,
        minSubtotal: rest.minSubtotal,
        maxUses: rest.maxUses,
        startsAt: startsAt ? new Date(startsAt) : undefined,
        endsAt: endsAt ? new Date(endsAt) : undefined,
      }),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Activate or deactivate a voucher' })
  @ApiDataResponse(VoucherDto, { description: 'Voucher updated' })
  @ApiStandardErrors()
  async update(
    @Param() params: UuidParam,
    @Body() body: UpdateVoucherDto,
  ): Promise<VoucherDto> {
    return toDto(await this.vouchers.setActive(params.id, body.isActive));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a voucher',
    description:
      'Hard delete; orders keep no voucher reference, so history stays intact.',
  })
  @ApiNoContentResponse('Voucher deleted, no body is sent')
  @ApiStandardErrors()
  async remove(@Param() params: UuidParam): Promise<void> {
    await this.vouchers.remove(params.id);
  }
}
