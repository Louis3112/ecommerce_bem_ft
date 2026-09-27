import { normalizePakasirMethod } from '@/platform/payments/pakasir/pakasir.client.js';
import { PakasirService } from '@/platform/payments/pakasir/pakasir.service.js';
import type { PaymentMethod } from '@/platform/payments/payment-providers.js';
import { PaymentRegistry } from '@/platform/payments/payment-registry.js';
import { Public } from '@/shared/auth/auth.decorators.js';
import { ApiException } from '@/shared/http/exception.js';
import {
  ApiDataResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Min } from 'class-validator';

export class PaymentProvidersDto {
  @ApiProperty({
    example: ['manual'],
    description: 'Names checkout currently accepts as `paymentMethod`',
  })
  providers: PaymentMethod[];
}

export class FeePreviewQuery {
  @ApiProperty({ example: 'qris' })
  @IsString()
  method!: string;

  @ApiProperty({ example: 298000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  amount!: number;
}

export class FeePreviewDto {
  @ApiProperty({ example: 2396 })
  fee!: number;
}

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly registry: PaymentRegistry,
    private readonly pakasir: PakasirService,
  ) {}

  @Get('providers')
  @Public()
  @ApiOperation({ summary: 'Payment providers checkout currently accepts' })
  @ApiDataResponse(PaymentProvidersDto, { description: 'Enabled providers' })
  @ApiStandardErrors()
  async providers(): Promise<PaymentProvidersDto> {
    return { providers: await this.registry.enabled() };
  }

  @Get('pakasir/fee')
  @Public()
  @ApiOperation({
    summary: 'Buyer-paid gateway fee preview',
    description:
      'What checkout adds on top for a pakasir:* method at this amount. Reference: https://pakasir.com/p/fee-calculator.',
  })
  @ApiDataResponse(FeePreviewDto, { description: 'Fee in rupiah' })
  @ApiStandardErrors()
  async feePreview(@Query() query: FeePreviewQuery): Promise<FeePreviewDto> {
    const method = normalizePakasirMethod(query.method);
    if (!method) {
      throw ApiException.badRequest(
        `Unknown Pakasir method "${query.method}". Reference: https://pakasir.com/p/create-transaction, Metode pembayaran.`,
      );
    }

    return { fee: await this.pakasir.feeFor(method, query.amount) };
  }
}
