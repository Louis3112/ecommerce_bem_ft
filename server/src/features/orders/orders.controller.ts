import { memoryStorage } from 'multer';
import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import { CurrentUser } from '@/shared/auth/current-user.decorator.js';
import { ApiException } from '@/shared/http/exception.js';
import { UuidParam } from '@/shared/http/uuid-param.dto.js';
import {
  ALLOWED_IMAGE_TYPES,
  isAllowedImageType,
  MAX_IMAGE_BYTES,
} from '@/platform/storage/image-upload.js';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import type { PaginatedData } from '@/shared/pagination/pagination.dto.js';
import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  CancelOrderDto,
  CheckoutDto,
  OrderDto,
  OrderQueryDto,
  OrderSummaryDto,
} from './dto/order.dto.js';
import { OrdersService } from './orders.service.js';

/**
 * A missing or blank header means the client did not ask for idempotency.
 * Overlong or non-UUID values are ignored rather than rejected: the header
 * is a reliability hint, not a contract, and a picky 400 here would turn a
 * safe retry into a failed checkout.
 */
function normalizeIdempotencyKey(
  value: string | undefined,
): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();

  if (trimmed === '' || trimmed.length > 64) {
    return undefined;
  }

  return trimmed;
}

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @ApiOperation({
    summary: 'Turn the cart into an order',
    description:
      'Checks availability and clears the cart. Stock is not reserved: the payment confirmation is what decrements it, so an order can still turn out to be unfulfillable and the confirmation will refuse it. Send Idempotency-Key with a UUID to make retries return the first order instead of placing another one.',
  })
  @ApiDataResponse(OrderDto, {
    status: HttpStatus.CREATED,
    description: 'Order placed',
  })
  @ApiStandardErrors([HttpStatus.SERVICE_UNAVAILABLE])
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CheckoutDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<OrderDto> {
    return this.orders.checkout(
      user,
      body,
      normalizeIdempotencyKey(idempotencyKey),
    );
  }

  @Get()
  @ApiOperation({ summary: 'Your orders, newest first' })
  @ApiPaginatedResponse(OrderSummaryDto)
  @ApiStandardErrors()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: OrderQueryDto,
  ): Promise<PaginatedData<OrderSummaryDto>> {
    return this.orders.listOwnOrders(user.id, query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'One of your orders',
    description:
      'Another account order answers 404, not 403, so nothing leaks.',
  })
  @ApiDataResponse(OrderDto)
  @ApiStandardErrors()
  detail(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UuidParam,
  ): Promise<OrderDto> {
    return this.orders.getOwnOrder(user.id, params.id);
  }

  @Post(':id/receipt')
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
    summary: 'Upload proof of transfer',
    description:
      'Only while the order waits for payment. Re-uploading replaces the previous receipt. Stored raw, never recompressed: it is evidence.',
  })
  @ApiDataResponse(OrderDto, { description: 'Receipt attached' })
  @ApiStandardErrors([
    HttpStatus.PAYLOAD_TOO_LARGE,
    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
  ])
  uploadReceipt(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UuidParam,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<OrderDto> {
    if (!file) {
      throw ApiException.badRequest(
        'Attach the receipt as a multipart field named `file`',
      );
    }

    return this.orders.uploadReceipt(user.id, params.id, file);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel your own order',
    description:
      'Only while it waits for payment. Once payment is confirmed the order cannot be cancelled.',
  })
  @ApiDataResponse(OrderDto, { description: 'Order cancelled' })
  @ApiStandardErrors()
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UuidParam,
    @Body() body: CancelOrderDto,
  ): Promise<OrderDto> {
    return this.orders.cancelOwnOrder(user.id, params.id, body.reason);
  }
}
