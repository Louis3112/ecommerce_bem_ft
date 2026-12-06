import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import { CurrentUser } from '@/shared/auth/current-user.decorator.js';
import { Roles } from '@/shared/auth/auth.decorators.js';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import type { PaginatedData } from '@/shared/pagination/pagination.dto.js';
import { UuidParam } from '@/shared/http/uuid-param.dto.js';
import { OrdersAdminService } from './orders.service.js';
import { OrderReportService } from './order-report.service.js';
import {
  AdminCancelOrderDto,
  AdminOrderQueryDto,
  BulkProcessOrdersResultDto,
  OrderDto,
  OrderExportQueryDto,
  OrderReportQueryDto,
  OrderSummaryDto,
  UpdateOrderStatusDto,
  VerifyPickupDto,
} from '../dto/order.dto.js';

@ApiTags('admin')
@Roles('admin')
@Controller('admin')
export class AdminOrdersController {
  constructor(
    private readonly orders: OrdersAdminService,
    private readonly reports: OrderReportService,
  ) { }

  @Get('orders/report')
  @ApiOperation({
    summary: 'Formatted 3-sheet Excel (.xlsx) order & revenue report',
    description:
      'Generates an Excel workbook with Ringkasan Pemesanan (LPJ-ready), Rekap Varian (production breakdown), and Detail Transaksi. Uses cash-basis paid_at for realized scopes and records the authenticated admin as document printer.',
  })
  @ApiStandardErrors()
  async exportReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: OrderReportQueryDto,
  ): Promise<StreamableFile> {
    const { buffer, filename } = await this.reports.generateXlsx(
      query,
      user.id,
    );

    return new StreamableFile(buffer, {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: `attachment; filename="${filename}"`,
    });
  }

  @Get('orders/export')
  @ApiOperation({
    summary: 'Orders as CSV for the bendahara',
    description:
      'Plain text, not the envelope: spreadsheets expect raw CSV. Capped at 5000 rows, newest first.',
  })
  @ApiStandardErrors()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="orders.csv"')
  async export(@Query() query: OrderExportQueryDto): Promise<StreamableFile> {
    const csv = await this.orders.exportCsv(query);

    return new StreamableFile(Buffer.from(csv, 'utf-8'));
  }

  @Get('orders')
  @ApiOperation({
    summary: 'Every order, newest first, searchable by number or buyer',
  })
  @ApiPaginatedResponse(OrderSummaryDto)
  @ApiStandardErrors()
  list(
    @Query() query: AdminOrderQueryDto,
  ): Promise<PaginatedData<OrderSummaryDto>> {
    return this.orders.list(query);
  }

  @Get('orders/:id')
  @ApiOperation({ summary: 'One order by id' })
  @ApiDataResponse(OrderDto)
  @ApiStandardErrors()
  detail(@Param() params: UuidParam): Promise<OrderDto> {
    return this.orders.get(params.id);
  }

  @Post('orders/:id/confirm-payment')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirm a manual transfer and take the stock',
    description:
      'This is where stock moves. Every line is decremented with a `stock >= quantity` guard, so a line that sold out meanwhile fails the whole confirmation with the offending SKUs listed, instead of going negative. Confirming twice is refused.',
  })
  @ApiDataResponse(OrderDto, { description: 'Order paid' })
  @ApiStandardErrors()
  confirmPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UuidParam,
  ): Promise<OrderDto> {
    return this.orders.confirmPayment(params.id, user.id);
  }

  @Patch('orders/:id/status')
  @ApiOperation({ summary: 'Move a paid order to processing, then completed' })
  @ApiDataResponse(OrderDto, { description: 'Order advanced' })
  @ApiStandardErrors()
  advanceStatus(
    @Param() params: UuidParam,
    @Body() body: UpdateOrderStatusDto,
  ): Promise<OrderDto> {
    return this.orders.advanceStatus(params.id, body);
  }

  @Post('orders/process-all-paid')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Move every paid order to processing in one atomic batch',
    description:
      'Transitions all orders currently in `paid` status to `processing` in a single UPDATE statement. Never touches `pending_payment`, `processing`, `completed`, or `cancelled` orders.',
  })
  @ApiDataResponse(BulkProcessOrdersResultDto, {
    description: 'Paid orders moved to processing',
  })
  @ApiStandardErrors()
  processAllPaid(): Promise<BulkProcessOrdersResultDto> {
    return this.orders.processAllPaid();
  }

  @Post('orders/verify-pickup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify a pickup code and complete the order',
    description:
      'The other half of the pickup code: the counter checks the code the buyer shows against the order number. Matching both atomically completes a paid or processing pickup order in one step. Anything else answers the same 404, so the endpoint cannot probe for order numbers or codes.',
  })
  @ApiDataResponse(OrderDto, {
    description: 'Pickup verified, order completed',
  })
  @ApiStandardErrors()
  verifyPickup(@Body() body: VerifyPickupDto): Promise<OrderDto> {
    return this.orders.verifyPickup(body.orderNumber, body.pickupCode);
  }

  @Post('orders/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel an unpaid, paid, or processing order',
    description:
      'Allowed for pending_payment, paid, and processing orders. Cancelling a paid or processing order atomically restores ready-stock inventory and invalidates its pickup code; completed orders cannot be cancelled.',
  })
  @ApiDataResponse(OrderDto, { description: 'Order cancelled' })
  @ApiStandardErrors()
  cancel(
    @Param() params: UuidParam,
    @Body() body: AdminCancelOrderDto,
  ): Promise<OrderDto> {
    return this.orders.cancel(params.id, body.reason);
  }
}
