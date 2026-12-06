import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '@/shared/pagination/pagination.dto.js';
import type {
  OrderStatus,
  ShippingMethod,
} from '@/platform/database/schema/orders.js';
import type { ProductSaleType } from '@/platform/database/schema/products.js';
import type { PaymentMethod } from '@/platform/payments/payment-providers.js';

export const ORDER_STATUSES: OrderStatus[] = [
  'pending_payment',
  'paid',
  'processing',
  'completed',
  'cancelled',
];

export const SHIPPING_METHODS: ShippingMethod[] = ['pickup', 'delivery'];

export const ADVANCEABLE_STATUSES: OrderStatus[] = ['processing', 'completed'];

export const PRODUCT_SALE_TYPES: ProductSaleType[] = [
  'ready_stock',
  'preorder',
];

export const ORDER_REPORT_SCOPES = [
  'paid_all',
  'completed',
  'pending_payment',
  'all',
] as const;

export type OrderReportScope = (typeof ORDER_REPORT_SCOPES)[number];

const PHONE_PATTERN = /^[0-9+\-\s()]{6,32}$/;

export class CheckoutDto {
  @ApiProperty({ enum: SHIPPING_METHODS, example: 'pickup' })
  @IsEnum(SHIPPING_METHODS)
  shippingMethod: ShippingMethod;

  @ApiPropertyOptional({
    example: 'manual',
    description: 'One of the enabled payment providers',
  })
  @IsString()
  @MaxLength(32)
  @IsOptional()
  paymentMethod?: string;

  @ApiPropertyOptional({
    example: 'HEMAT10',
    description: 'Discount code; validated against subtotal at checkout',
  })
  @IsString()
  @MaxLength(32)
  @IsOptional()
  voucherCode?: string;

  /**
   * ValidateIf rather than IsOptional: the delivery fields are required when the
   * method is delivery and ignored when it is pickup, so the same DTO covers
   * both without a conditional in the service.
   */
  @ApiPropertyOptional({
    example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40',
    description: 'Required for delivery, from GET /delivery-zones',
  })
  @ValidateIf((input: CheckoutDto) => input.shippingMethod === 'delivery')
  @IsString()
  @IsNotEmpty()
  deliveryZoneId?: string;

  @ApiPropertyOptional({
    example: 'Ayu Pratiwi',
    description: 'Required for delivery',
  })
  @ValidateIf((input: CheckoutDto) => input.shippingMethod === 'delivery')
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  recipientName?: string;

  @ApiPropertyOptional({
    example: '081234567890',
    description: 'Required for delivery',
  })
  @ValidateIf((input: CheckoutDto) => input.shippingMethod === 'delivery')
  @Matches(PHONE_PATTERN, { message: 'recipientPhone must be a phone number' })
  recipientPhone?: string;

  @ApiPropertyOptional({
    example: 'Gedung A1 Fakultas Teknik, Jalan Ketintang, Surabaya',
    description: 'Required for delivery',
  })
  @ValidateIf((input: CheckoutDto) => input.shippingMethod === 'delivery')
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  address?: string;

  @ApiPropertyOptional({ example: 'Ambil setelah jam 14.00' })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  note?: string;
}

export class CancelOrderDto {
  @ApiPropertyOptional({ example: 'Salah pilih ukuran' })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  reason?: string;
}

export class AdminCancelOrderDto {
  @ApiProperty({
    example: 'Stok habis sebelum pembayaran dikonfirmasi',
    description:
      'Why the order is cancelled. Only an order still waiting for payment can be cancelled.',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: ADVANCEABLE_STATUSES, example: 'processing' })
  @IsEnum(ADVANCEABLE_STATUSES)
  status: OrderStatus;
}

export class VerifyPickupDto {
  @ApiProperty({ example: 'INV-202609-0001' })
  @IsString()
  @MaxLength(32)
  orderNumber: string;

  @ApiProperty({ example: 'A3F9K2' })
  @IsString()
  @MaxLength(12)
  pickupCode: string;
}

export class OrderQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ORDER_STATUSES })
  @IsEnum(ORDER_STATUSES)
  @IsOptional()
  status?: OrderStatus;
}

export class AdminOrderQueryDto extends OrderQueryDto {
  @ApiPropertyOptional({
    description: 'Order number or buyer email',
    example: 'INV-202609',
  })
  @IsString()
  @MaxLength(120)
  @IsOptional()
  search?: string;
}

export class OrderExportQueryDto {
  @ApiPropertyOptional({
    enum: ORDER_STATUSES,
    description: 'Export only this status; omit for all',
  })
  @IsEnum(ORDER_STATUSES)
  @IsOptional()
  status?: OrderStatus;

  @ApiPropertyOptional({
    example: '2026-09',
    description: 'Month as YYYY-MM in Asia/Jakarta; omit for all time',
  })
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'month must look like YYYY-MM',
  })
  @IsOptional()
  month?: string;

  @ApiPropertyOptional({
    example: '2026-11-01',
    description: 'Inclusive start date (YYYY-MM-DD, Asia/Jakarta)',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'startDate must look like YYYY-MM-DD',
  })
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Inclusive end date (YYYY-MM-DD, Asia/Jakarta)',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'endDate must look like YYYY-MM-DD',
  })
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({
    enum: ORDER_REPORT_SCOPES,
    description:
      'Preset status scope (paid_all, completed, pending_payment, all); overrides status when provided',
  })
  @IsEnum(ORDER_REPORT_SCOPES)
  @IsOptional()
  scope?: OrderReportScope;

  @ApiPropertyOptional({
    enum: PRODUCT_SALE_TYPES,
    description: 'Filter orders by sale type (ready_stock or preorder)',
  })
  @IsEnum(PRODUCT_SALE_TYPES)
  @IsOptional()
  saleType?: ProductSaleType;
}

export class OrderReportQueryDto {
  @ApiProperty({
    example: '2026-11-01',
    description: 'Inclusive start date (YYYY-MM-DD, Asia/Jakarta)',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'startDate must look like YYYY-MM-DD',
  })
  startDate: string;

  @ApiProperty({
    example: '2026-12-31',
    description: 'Inclusive end date (YYYY-MM-DD, Asia/Jakarta)',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'endDate must look like YYYY-MM-DD',
  })
  endDate: string;

  @ApiPropertyOptional({
    enum: ORDER_REPORT_SCOPES,
    default: 'paid_all',
    description:
      'Order status scope: paid_all (default, realized revenue), completed, pending_payment, or all',
  })
  @IsEnum(ORDER_REPORT_SCOPES)
  @IsOptional()
  scope?: OrderReportScope = 'paid_all';

  @ApiPropertyOptional({
    enum: PRODUCT_SALE_TYPES,
    description: 'Filter by ready_stock or preorder; omit to include both',
  })
  @IsEnum(PRODUCT_SALE_TYPES)
  @IsOptional()
  saleType?: ProductSaleType;
}

export class OrderItemDto {
  @ApiProperty({ example: 'Faculty Hoodie' })
  productName: string;

  @ApiProperty({ example: 'faculty-hoodie' })
  productSlug: string;

  @ApiProperty({ example: 'FACULTY-HOODIE-L-BLACK' })
  variantSku: string;

  @ApiPropertyOptional({ nullable: true, example: 'L' })
  size: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Black' })
  color: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Oversized' })
  model: string | null;

  @ApiProperty({
    enum: ['ready_stock', 'preorder'],
    example: 'ready_stock',
  })
  saleType: ProductSaleType;

  @ApiProperty({ example: 149000 })
  unitPrice: number;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 298000 })
  lineTotal: number;
}

export class PaymentInstructionsDto {
  @ApiPropertyOptional({ example: 'BCA' })
  bankName?: string;

  @ApiPropertyOptional({ example: '1234567890' })
  accountNumber?: string;

  @ApiPropertyOptional({ example: 'FT UNESA Store' })
  accountName?: string;

  @ApiPropertyOptional({
    example: 'http://localhost:3000/uploads/settings/qris-123.png',
    description: 'Uploaded static QRIS image URL when configured by an admin',
  })
  qrisImageUrl?: string;

  @ApiPropertyOptional({
    example: 'Transfer tepat sampai digit terakhir, lalu unggah bukti.',
  })
  instructions?: string;
}

export class OrderSummaryDto {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  id: string;

  @ApiProperty({ example: 'INV-202609-0001' })
  orderNumber: string;

  @ApiProperty({ enum: ORDER_STATUSES, example: 'pending_payment' })
  status: OrderStatus;

  @ApiProperty({ example: 2 })
  itemCount: number;

  @ApiProperty({ example: 303000 })
  total: number;

  @ApiProperty({ example: '2026-09-21T10:00:00.000Z' })
  createdAt: string;
}

export class OrderDto {
  @ApiProperty({ example: '05f1c0b7-2f4a-4b8e-9c1d-7a3e5f2b8c40' })
  id: string;

  @ApiProperty({ example: 'INV-202609-0001' })
  orderNumber: string;

  @ApiProperty({ enum: ORDER_STATUSES, example: 'pending_payment' })
  status: OrderStatus;

  @ApiProperty({ enum: SHIPPING_METHODS, example: 'delivery' })
  shippingMethod: ShippingMethod;

  @ApiPropertyOptional({ nullable: true, example: 'Dalam kampus' })
  deliveryZoneName: string | null;

  @ApiProperty({ example: 5000 })
  shippingFee: number;

  @ApiProperty({ example: 298000 })
  subtotal: number;

  @ApiProperty({ example: 0 })
  discountAmount: number;

  @ApiPropertyOptional({ nullable: true, example: 'HEMAT10' })
  voucherCode: string | null;

  @ApiProperty({
    example: 0,
    description: 'Gateway fee paid by the buyer; 0 for manual orders',
  })
  gatewayFee: number;

  @ApiProperty({ example: 303000 })
  total: number;

  @ApiPropertyOptional({ nullable: true, example: 'Ayu Pratiwi' })
  recipientName: string | null;

  @ApiPropertyOptional({ nullable: true, example: '081234567890' })
  recipientPhone: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'Gedung A1 Fakultas Teknik, Jalan Ketintang, Surabaya',
  })
  address: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Ambil setelah jam 14.00' })
  note: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'buyer@example.com' })
  buyerEmail: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Ayu Pratiwi' })
  buyerName: string | null;

  @ApiPropertyOptional({ nullable: true, example: '2026-09-21T10:05:00.000Z' })
  paidAt: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: '2026-09-21T10:06:00.000Z',
  })
  cancelledAt: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Salah pilih ukuran' })
  cancelledReason: string | null;

  @ApiProperty({
    type: String,
    example: 'manual',
    description:
      'Frozen at checkout; a later settings change cannot rewrite it',
  })
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({
    nullable: true,
    example: 'vwiqpcriq',
    description: 'Provider reference: invoice id, VA number, QR payload',
  })
  paymentReference: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'http://localhost:3000/uploads/receipts/bukti-transfer.png',
    description: 'Proof of transfer, uploaded by the buyer while unpaid',
  })
  receiptUrl: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: '2026-09-21T10:02:00.000Z',
  })
  receiptUploadedAt: string | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 'A3F9K2',
    description:
      'Shown at the faculty store on pickup. Minted when payment is confirmed, pickup orders only.',
  })
  pickupCode: string | null;

  @ApiProperty({ example: '2026-09-21T10:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-09-21T10:00:00.000Z' })
  updatedAt: string;

  @ApiProperty({ type: () => [OrderItemDto] })
  items: OrderItemDto[];

  @ApiPropertyOptional({
    type: () => PaymentInstructionsDto,
    nullable: true,
    description:
      'Present while the order waits for payment, when the account details are configured',
  })
  paymentInstructions: PaymentInstructionsDto | null;

  @ApiPropertyOptional({
    type: 'object',
    nullable: true,
    additionalProperties: { type: 'string' },
    // Carries qrString/vaNumber/paymentLink/expiredAt for gateway orders.
    description:
      'Gateway payment payload (QR string, VA number, or link) for gateway orders while unpaid',
  })
  paymentAction: Record<string, string> | null;
}
