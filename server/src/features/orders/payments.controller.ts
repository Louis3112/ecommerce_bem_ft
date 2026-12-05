import type { PaymentMethod } from '@/platform/payments/payment-providers.js';
import { PaymentRegistry } from '@/platform/payments/payment-registry.js';
import { Public } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';

export class PaymentProvidersDto {
  @ApiProperty({
    example: ['manual'],
    description: 'Names checkout currently accepts as `paymentMethod`',
  })
  providers: PaymentMethod[];
}

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly registry: PaymentRegistry) {}

  @Get('providers')
  @Public()
  @ApiOperation({ summary: 'Payment providers checkout currently accepts' })
  @ApiDataResponse(PaymentProvidersDto, { description: 'Enabled providers' })
  @ApiStandardErrors()
  async providers(): Promise<PaymentProvidersDto> {
    return { providers: await this.registry.enabled() };
  }
}
