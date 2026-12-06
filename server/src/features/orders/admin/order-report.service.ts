import { Inject, Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import type { SQL } from 'drizzle-orm';
import { and, asc, desc, eq, exists, gte, inArray, lt, sql } from 'drizzle-orm';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { orderItems } from '@/platform/database/schema/order-items.js';
import type { OrderStatus } from '@/platform/database/schema/orders.js';
import { orders } from '@/platform/database/schema/orders.js';
import type { ProductSaleType } from '@/platform/database/schema/products.js';
import { users } from '@/platform/database/schema/users.js';
import { ApiException } from '@/shared/http/exception.js';
import type {
  OrderReportQueryDto,
  OrderReportScope,
} from '../dto/order.dto.js';

const MAX_REPORT_DAYS = 366;
const DETAIL_ROW_LIMIT = 5000;
const MS_PER_DAY = 86_400_000;
const PAID_STATUSES: OrderStatus[] = ['paid', 'processing', 'completed'];

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

const SCOPE_LABELS: Record<OrderReportScope, string> = {
  paid_all: 'Semua Terbayar (Sudah Dibayar, Diproses, Selesai)',
  completed: 'Selesai Saja',
  pending_payment: 'Menunggu Pembayaran (Belum Realisasi)',
  all: 'Semua Status (Detail Lengkap; Ringkasan Khusus Terbayar)',
};

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Menunggu Pembayaran',
  paid: 'Sudah Dibayar',
  processing: 'Diproses',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

const SALE_TYPE_LABELS: Record<ProductSaleType, string> = {
  ready_stock: 'Ready Stock',
  preorder: 'Pre-Order',
};

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF2E6B2E' },
};

const TOTAL_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFEAF3EA' },
};

const WARN_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFFF3CD' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  left: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  bottom: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  right: { style: 'thin', color: { argb: 'FFBFBFBF' } },
};

const MEDIUM_BOX_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'medium', color: { argb: 'FF2E6B2E' } },
  left: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  bottom: { style: 'medium', color: { argb: 'FF2E6B2E' } },
  right: { style: 'thin', color: { argb: 'FFBFBFBF' } },
};

const IDR_NUM_FMT = '"Rp "#,##0';
const REPORT_FONT = 'Aptos Narrow';

export interface ReportDateWindow {
  startDate: string;
  endDate: string;
  startAt: Date;
  endExclusive: Date;
  dayCount: number;
}

interface ParsedDateParts {
  year: number;
  month: number;
  day: number;
}

function parseCalendarDate(raw: string, field: string): ParsedDateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) {
    throw ApiException.badRequest(`${field} must look like YYYY-MM-DD`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw ApiException.badRequest(`${field} is not a valid calendar date`);
  }
  return { year, month, day };
}

/**
 * Converts inclusive YYYY-MM-DD dates in Asia/Jakarta (+07:00) into half-open
 * UTC bounds `[startAt, endExclusive)` so PostgreSQL can use B-tree indexes.
 */
export function parseReportWindow(
  startDate: string,
  endDate: string,
): ReportDateWindow {
  parseCalendarDate(startDate, 'startDate');
  parseCalendarDate(endDate, 'endDate');

  const startAt = new Date(`${startDate}T00:00:00.000+07:00`);
  const endDayStart = new Date(`${endDate}T00:00:00.000+07:00`);
  if (endDayStart < startAt) {
    throw ApiException.badRequest('endDate must be on or after startDate');
  }

  const endExclusive = new Date(endDayStart.getTime() + MS_PER_DAY);
  const dayCount = Math.round(
    (endExclusive.getTime() - startAt.getTime()) / MS_PER_DAY,
  );
  if (dayCount > MAX_REPORT_DAYS) {
    throw ApiException.badRequest(
      `Report range cannot exceed ${MAX_REPORT_DAYS} days`,
    );
  }

  return { startDate, endDate, startAt, endExclusive, dayCount };
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function formatPeriodTitle(startDate: string, endDate: string): string {
  const s = parseCalendarDate(startDate, 'startDate');
  const e = parseCalendarDate(endDate, 'endDate');
  const isFullStart = s.day === 1;
  const isFullEnd = e.day === lastDayOfMonth(e.year, e.month);

  if (isFullStart && isFullEnd) {
    const startMonth = MONTHS_ID[s.month - 1]!.toUpperCase();
    const endMonth = MONTHS_ID[e.month - 1]!.toUpperCase();
    if (s.year === e.year && s.month === e.month) {
      return `${startMonth} ${s.year}`;
    }
    if (s.year === e.year) {
      return `${startMonth} - ${endMonth} ${s.year}`;
    }
    return `${startMonth} ${s.year} - ${endMonth} ${e.year}`;
  }

  if (startDate === endDate) {
    return `${s.day} ${MONTHS_ID[s.month - 1]!.toUpperCase()} ${s.year}`;
  }

  const sShort = MONTHS_SHORT_ID[s.month - 1]!.toUpperCase();
  const eShort = MONTHS_SHORT_ID[e.month - 1]!.toUpperCase();
  if (s.year === e.year) {
    return `${s.day} ${sShort} - ${e.day} ${eShort} ${s.year}`;
  }
  return `${s.day} ${sShort} ${s.year} - ${e.day} ${eShort} ${e.year}`;
}

function formatWibDate(date: Date, withTime: boolean): string {
  const wib = new Date(date.getTime() + 7 * 3_600_000);
  const day = wib.getUTCDate();
  const month = MONTHS_ID[wib.getUTCMonth()]!;
  const year = wib.getUTCFullYear();
  if (!withTime) {
    return `${day} ${month} ${year}`;
  }
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const mm = String(wib.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm} WIB`;
}

function formatWibTimestamp(date: Date | null): string {
  if (!date) return '—';
  const wib = new Date(date.getTime() + 7 * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${wib.getUTCFullYear()}-${pad(wib.getUTCMonth() + 1)}-${pad(wib.getUTCDate())} ${pad(wib.getUTCHours())}:${pad(wib.getUTCMinutes())}`;
}

export function formatSummaryItemLabel(
  productName: string,
  unitPrice: number,
  sizes: readonly string[],
  minPriceForGroup: number,
  hasMultiplePrices: boolean,
): string {
  if (!hasMultiplePrices) {
    return productName;
  }
  if (unitPrice === minPriceForGroup) {
    return `${productName} (Standar)`;
  }
  const cleanSizes = [...new Set(sizes.filter((s) => s.trim().length > 0))];
  if (cleanSizes.length > 0) {
    return `${productName} (${cleanSizes.join(', ')})`;
  }
  return `${productName} (Varian Khusus)`;
}

export interface SummaryRow {
  productName: string;
  saleType: ProductSaleType;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  sizes: string[];
}

export interface VariantBreakdownRow {
  productName: string;
  saleType: ProductSaleType;
  variantSku: string;
  color: string | null;
  model: string | null;
  size: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface FinancialTotals {
  orderCount: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  gatewayFee: number;
  total: number;
}

export interface DetailOrderRow {
  orderNumber: string;
  status: OrderStatus;
  saleTypes: ProductSaleType[];
  buyerName: string;
  buyerEmail: string;
  shippingMethod: string;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  voucherCode: string | null;
  shippingFee: number;
  total: number;
  paidAt: Date | null;
  createdAt: Date;
}

export interface ReportWorkbookInput {
  window: ReportDateWindow;
  scope: OrderReportScope;
  saleType?: ProductSaleType;
  printedBy: string;
  printedAt: Date;
  summaryRows: SummaryRow[];
  variantRows: VariantBreakdownRow[];
  totals: FinancialTotals;
  detailRows: DetailOrderRow[];
  detailTruncated: boolean;
}

function styleHeaderRow(row: ExcelJS.Row, colCount: number): void {
  row.height = 24;
  for (let col = 1; col <= colCount; col += 1) {
    const cell = row.getCell(col);
    cell.fill = HEADER_FILL;
    cell.font = {
      name: REPORT_FONT,
      size: 11,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.alignment = {
      horizontal: 'center',
      vertical: 'middle',
      wrapText: true,
    };
    cell.border = THIN_BORDER;
  }
}

export async function buildOrderReportWorkbook(
  input: ReportWorkbookInput,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = input.printedBy;
  workbook.created = input.printedAt;

  buildSummarySheet(workbook, input);
  buildVariantSheet(workbook, input);
  buildDetailSheet(workbook, input);

  const raw = await workbook.xlsx.writeBuffer();
  return Buffer.from(raw);
}

function buildSummarySheet(
  workbook: ExcelJS.Workbook,
  input: ReportWorkbookInput,
): void {
  const sheet = workbook.addWorksheet('Ringkasan Pemesanan', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
  });

  const periodTitle = formatPeriodTitle(
    input.window.startDate,
    input.window.endDate,
  );
  const typeTag = input.saleType
    ? ` — ${SALE_TYPE_LABELS[input.saleType].toUpperCase()}`
    : '';
  const titleText = `RINCIAN PEMESANAN PERIODE ${periodTitle}${typeTag}`;

  sheet.mergeCells('A1:E1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = titleText;
  titleCell.font = { name: REPORT_FONT, size: 13, bold: true };
  titleCell.alignment = { horizontal: 'left', vertical: 'middle' };
  sheet.getRow(1).height = 26;

  let currentRow = 2;
  if (input.scope === 'pending_payment' || input.scope === 'all') {
    sheet.mergeCells(`A${currentRow}:E${currentRow}`);
    const noteCell = sheet.getCell(`A${currentRow}`);
    noteCell.value =
      input.scope === 'pending_payment'
        ? 'CATATAN: Laporan ini hanya memuat pesanan menunggu pembayaran (BUKAN omzet realisasi).'
        : 'CATATAN: Ringkasan item & omzet hanya menghitung pesanan terbayar. Lihat sheet "Detail Transaksi" untuk seluruh status.';
    noteCell.fill = WARN_FILL;
    noteCell.font = {
      name: REPORT_FONT,
      size: 10,
      bold: true,
      color: { argb: 'FF7A5600' },
    };
    noteCell.alignment = { horizontal: 'left', vertical: 'middle' };
    sheet.getRow(currentRow).height = 20;
    currentRow += 1;
  }

  const headerRow = sheet.getRow(currentRow);
  headerRow.values = ['Item', 'Tipe', 'Jumlah (Pcs)', 'Harga Satuan', 'Total'];
  styleHeaderRow(headerRow, 5);
  currentRow += 1;

  // Group prices per (productName, saleType) so distinct price tiers get readable labels.
  const priceTiers = new Map<string, Set<number>>();
  for (const row of input.summaryRows) {
    const key = `${row.productName}::${row.saleType}`;
    const set = priceTiers.get(key) ?? new Set<number>();
    set.add(row.unitPrice);
    priceTiers.set(key, set);
  }

  let totalQty = 0;
  let totalProductGross = 0;

  if (input.summaryRows.length === 0) {
    sheet.mergeCells(`A${currentRow}:E${currentRow}`);
    const emptyCell = sheet.getCell(`A${currentRow}`);
    emptyCell.value = 'Tidak ada data pemesanan pada periode dan filter ini.';
    emptyCell.font = {
      name: REPORT_FONT,
      size: 11,
      italic: true,
      color: { argb: 'FF666666' },
    };
    emptyCell.alignment = { horizontal: 'center', vertical: 'middle' };
    emptyCell.border = THIN_BORDER;
    sheet.getRow(currentRow).height = 22;
    currentRow += 1;
  } else {
    for (const row of input.summaryRows) {
      const key = `${row.productName}::${row.saleType}`;
      const tiers = priceTiers.get(key)!;
      const minPrice = Math.min(...tiers);
      const label = formatSummaryItemLabel(
        row.productName,
        row.unitPrice,
        row.sizes,
        minPrice,
        tiers.size > 1,
      );

      totalQty += row.quantity;
      totalProductGross += row.lineTotal;

      const excelRow = sheet.getRow(currentRow);
      excelRow.values = [
        label,
        SALE_TYPE_LABELS[row.saleType],
        row.quantity,
        row.unitPrice,
        row.lineTotal,
      ];
      excelRow.height = 20;
      excelRow.font = { name: REPORT_FONT, size: 11 };

      excelRow.getCell(1).alignment = {
        horizontal: 'left',
        vertical: 'middle',
      };
      excelRow.getCell(2).alignment = {
        horizontal: 'center',
        vertical: 'middle',
      };
      excelRow.getCell(3).alignment = {
        horizontal: 'center',
        vertical: 'middle',
      };
      excelRow.getCell(3).numFmt = '#,##0';
      excelRow.getCell(4).alignment = {
        horizontal: 'right',
        vertical: 'middle',
      };
      excelRow.getCell(4).numFmt = IDR_NUM_FMT;
      excelRow.getCell(5).alignment = {
        horizontal: 'right',
        vertical: 'middle',
      };
      excelRow.getCell(5).numFmt = IDR_NUM_FMT;

      for (let col = 1; col <= 5; col += 1) {
        excelRow.getCell(col).border = THIN_BORDER;
      }
      currentRow += 1;
    }
  }

  // Total Qty & Gross Product Subtotal row (unit price column deliberately blank).
  const totalRow = sheet.getRow(currentRow);
  totalRow.values = ['Total Produk', '', totalQty, '', totalProductGross];
  totalRow.height = 22;
  totalRow.font = { name: REPORT_FONT, size: 11, bold: true };
  totalRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
  totalRow.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };
  totalRow.getCell(3).numFmt = '#,##0" pcs"';
  totalRow.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
  totalRow.getCell(5).numFmt = IDR_NUM_FMT;
  for (let col = 1; col <= 5; col += 1) {
    totalRow.getCell(col).border = THIN_BORDER;
  }
  currentRow += 1;

  // Reconciliation lines: Voucher Discount, plus legacy Shipping/Gateway Fees only when non-zero.
  const reconLines: Array<{ label: string; amount: number }> = [
    { label: 'Potongan Voucher', amount: -input.totals.discountAmount },
  ];
  if (input.totals.shippingFee > 0) {
    reconLines.push({
      label: 'Ongkir',
      amount: input.totals.shippingFee,
    });
  }
  if (input.totals.gatewayFee > 0) {
    reconLines.push({
      label: 'Biaya Layanan Gateway',
      amount: input.totals.gatewayFee,
    });
  }

  for (const line of reconLines) {
    sheet.mergeCells(`A${currentRow}:D${currentRow}`);
    const row = sheet.getRow(currentRow);
    row.getCell(1).value = line.label;
    row.getCell(1).alignment = { horizontal: 'right', vertical: 'middle' };
    row.getCell(5).value = line.amount;
    row.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
    row.getCell(5).numFmt = IDR_NUM_FMT;
    row.font = { name: REPORT_FONT, size: 11 };
    row.height = 20;
    for (let col = 1; col <= 5; col += 1) {
      row.getCell(col).border = THIN_BORDER;
    }
    currentRow += 1;
  }

  // Final Net Omzet row
  sheet.mergeCells(`A${currentRow}:D${currentRow}`);
  const omzetRow = sheet.getRow(currentRow);
  omzetRow.getCell(1).value =
    input.scope === 'pending_payment'
      ? 'Estimasi Total Menunggu Pembayaran'
      : 'Total Omzet (Kas Masuk)';
  omzetRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
  omzetRow.getCell(5).value = input.totals.total;
  omzetRow.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
  omzetRow.getCell(5).numFmt = IDR_NUM_FMT;
  omzetRow.font = { name: REPORT_FONT, size: 12, bold: true };
  omzetRow.height = 28;
  for (let col = 1; col <= 5; col += 1) {
    omzetRow.getCell(col).fill = TOTAL_FILL;
    omzetRow.getCell(col).border = MEDIUM_BOX_BORDER;
  }
  currentRow += 2;

  // Document audit metadata footer
  const metaRows: Array<[string, string]> = [
    ['Tanggal pembuatan dokumen', formatWibDate(input.printedAt, true)],
    ['Pencetak dokumen', input.printedBy],
    ['Cakupan status', SCOPE_LABELS[input.scope]],
    [
      'Filter tipe penjualan',
      input.saleType
        ? SALE_TYPE_LABELS[input.saleType]
        : 'Semua (Ready Stock & Pre-Order)',
    ],
    ['Jumlah pesanan terhitung', `${input.totals.orderCount} pesanan`],
  ];

  for (const [label, value] of metaRows) {
    sheet.mergeCells(`A${currentRow}:E${currentRow}`);
    const cell = sheet.getCell(`A${currentRow}`);
    cell.value = `${label}: ${value}`;
    cell.font = { name: REPORT_FONT, size: 10, color: { argb: 'FF333333' } };
    sheet.getRow(currentRow).height = 18;
    currentRow += 1;
  }

  sheet.columns = [
    { width: 42 },
    { width: 15 },
    { width: 16 },
    { width: 18 },
    { width: 22 },
  ];
}

function buildVariantSheet(
  workbook: ExcelJS.Workbook,
  input: ReportWorkbookInput,
): void {
  const sheet = workbook.addWorksheet('Rekap Varian', {
    views: [{ state: 'frozen', ySplit: 2 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
  });

  sheet.mergeCells('A1:H1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = `REKAP VARIAN & UKURAN (${formatPeriodTitle(input.window.startDate, input.window.endDate)})`;
  titleCell.font = { name: REPORT_FONT, size: 12, bold: true };
  sheet.getRow(1).height = 24;

  const headerRow = sheet.getRow(2);
  headerRow.values = [
    'Produk',
    'Tipe',
    'SKU',
    'Warna',
    'Model',
    'Ukuran',
    'Jumlah (Pcs)',
    'Total',
  ];
  styleHeaderRow(headerRow, 8);

  let rowIdx = 3;
  let totalQty = 0;
  let totalAmount = 0;

  for (const item of input.variantRows) {
    totalQty += item.quantity;
    totalAmount += item.lineTotal;

    const row = sheet.getRow(rowIdx);
    row.values = [
      item.productName,
      SALE_TYPE_LABELS[item.saleType],
      item.variantSku,
      item.color ?? '—',
      item.model ?? '—',
      item.size ?? '—',
      item.quantity,
      item.lineTotal,
    ];
    row.height = 20;
    row.font = { name: REPORT_FONT, size: 11 };
    row.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(6).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(7).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(7).numFmt = '#,##0';
    row.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };
    row.getCell(8).numFmt = IDR_NUM_FMT;
    for (let col = 1; col <= 8; col += 1) {
      row.getCell(col).border = THIN_BORDER;
    }
    rowIdx += 1;
  }

  sheet.mergeCells(`A${rowIdx}:F${rowIdx}`);
  const totalRow = sheet.getRow(rowIdx);
  totalRow.getCell(1).value = 'Total Keseluruhan';
  totalRow.getCell(1).alignment = { horizontal: 'right', vertical: 'middle' };
  totalRow.getCell(7).value = totalQty;
  totalRow.getCell(7).alignment = { horizontal: 'center', vertical: 'middle' };
  totalRow.getCell(7).numFmt = '#,##0" pcs"';
  totalRow.getCell(8).value = totalAmount;
  totalRow.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };
  totalRow.getCell(8).numFmt = IDR_NUM_FMT;
  totalRow.font = { name: REPORT_FONT, size: 11, bold: true };
  totalRow.height = 22;
  for (let col = 1; col <= 8; col += 1) {
    totalRow.getCell(col).fill = TOTAL_FILL;
    totalRow.getCell(col).border = MEDIUM_BOX_BORDER;
  }

  sheet.columns = [
    { width: 32 },
    { width: 14 },
    { width: 26 },
    { width: 14 },
    { width: 14 },
    { width: 12 },
    { width: 14 },
    { width: 20 },
  ];
}

function buildDetailSheet(
  workbook: ExcelJS.Workbook,
  input: ReportWorkbookInput,
): void {
  const sheet = workbook.addWorksheet('Detail Transaksi', {
    views: [{ state: 'frozen', ySplit: 2 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
  });

  sheet.mergeCells('A1:K1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = `DETAIL TRANSAKSI (${formatPeriodTitle(input.window.startDate, input.window.endDate)})${input.detailTruncated ? ` — Menampilkan ${DETAIL_ROW_LIMIT} pesanan terbaru` : ''}`;
  titleCell.font = { name: REPORT_FONT, size: 12, bold: true };
  sheet.getRow(1).height = 24;

  const headerRow = sheet.getRow(2);
  headerRow.values = [
    'No. Pesanan',
    'Status',
    'Tipe',
    'Tanggal Pesan (WIB)',
    'Tanggal Bayar (WIB)',
    'Nama Pembeli',
    'Email Pembeli',
    'Metode Bayar',
    'Subtotal',
    'Diskon',
    'Total',
  ];
  styleHeaderRow(headerRow, 11);

  let rowIdx = 3;
  for (const order of input.detailRows) {
    const typeLabel =
      order.saleTypes.length > 0
        ? order.saleTypes.map((t) => SALE_TYPE_LABELS[t]).join(', ')
        : '—';
    const row = sheet.getRow(rowIdx);
    row.values = [
      order.orderNumber,
      ORDER_STATUS_LABELS[order.status],
      typeLabel,
      formatWibTimestamp(order.createdAt),
      formatWibTimestamp(order.paidAt),
      order.buyerName,
      order.buyerEmail,
      order.paymentMethod,
      order.subtotal,
      order.discountAmount,
      order.total,
    ];
    row.height = 20;
    row.font = { name: REPORT_FONT, size: 10 };
    row.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(8).alignment = { horizontal: 'center', vertical: 'middle' };
    for (const col of [9, 10, 11]) {
      row.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' };
      row.getCell(col).numFmt = IDR_NUM_FMT;
    }
    for (let col = 1; col <= 11; col += 1) {
      row.getCell(col).border = THIN_BORDER;
    }
    rowIdx += 1;
  }

  sheet.columns = [
    { width: 20 },
    { width: 16 },
    { width: 14 },
    { width: 18 },
    { width: 18 },
    { width: 24 },
    { width: 28 },
    { width: 14 },
    { width: 16 },
    { width: 14 },
    { width: 18 },
  ];
}

@Injectable()
export class OrderReportService {
  constructor(@Inject(DATABASE) private readonly db: Database) { }

  async generateXlsx(
    query: OrderReportQueryDto,
    adminUserId: string,
  ): Promise<{ buffer: Buffer; filename: string }> {
    const window = parseReportWindow(query.startDate, query.endDate);
    const scope: OrderReportScope = query.scope ?? 'paid_all';
    const saleType = query.saleType;

    const printedBy = await this.resolvePrinterName(adminUserId);
    const summaryOrderWhere = this.buildOrderWhere(
      window,
      scope,
      saleType,
      true,
    );
    const detailOrderWhere = this.buildOrderWhere(
      window,
      scope,
      saleType,
      false,
    );

    const itemWhereParts: SQL[] = [summaryOrderWhere];
    if (saleType !== undefined) {
      itemWhereParts.push(eq(orderItems.saleType, saleType));
    }
    const itemWhere = and(...itemWhereParts);

    const [summaryRows, variantRows, totalsRows, detailRowsRaw] =
      await Promise.all([
        this.db
          .select({
            productName: orderItems.productName,
            saleType: orderItems.saleType,
            unitPrice: orderItems.unitPrice,
            quantity: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
            lineTotal: sql<number>`coalesce(sum(${orderItems.lineTotal}), 0)::int`,
            sizes: sql<
              string[]
            >`coalesce(json_agg(distinct ${orderItems.size}) filter (where ${orderItems.size} is not null and ${orderItems.size} <> ''), '[]'::json)`,
          })
          .from(orderItems)
          .innerJoin(orders, eq(orders.id, orderItems.orderId))
          .where(itemWhere)
          .groupBy(
            orderItems.productName,
            orderItems.saleType,
            orderItems.unitPrice,
          )
          .orderBy(
            asc(orderItems.saleType),
            asc(orderItems.productName),
            asc(orderItems.unitPrice),
          ),

        this.db
          .select({
            productName: orderItems.productName,
            saleType: orderItems.saleType,
            variantSku: orderItems.variantSku,
            color: orderItems.color,
            model: orderItems.model,
            size: orderItems.size,
            unitPrice: orderItems.unitPrice,
            quantity: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
            lineTotal: sql<number>`coalesce(sum(${orderItems.lineTotal}), 0)::int`,
          })
          .from(orderItems)
          .innerJoin(orders, eq(orders.id, orderItems.orderId))
          .where(itemWhere)
          .groupBy(
            orderItems.productName,
            orderItems.saleType,
            orderItems.variantSku,
            orderItems.color,
            orderItems.model,
            orderItems.size,
            orderItems.unitPrice,
          )
          .orderBy(
            asc(orderItems.saleType),
            asc(orderItems.productName),
            asc(orderItems.color),
            asc(orderItems.model),
            asc(orderItems.size),
            asc(orderItems.variantSku),
          ),

        this.db
          .select({
            orderCount: sql<number>`count(*)::int`,
            subtotal: sql<number>`coalesce(sum(${orders.subtotal}), 0)::int`,
            discountAmount: sql<number>`coalesce(sum(${orders.discountAmount}), 0)::int`,
            shippingFee: sql<number>`coalesce(sum(${orders.shippingFee}), 0)::int`,
            gatewayFee: sql<number>`coalesce(sum(${orders.gatewayFee}), 0)::int`,
            total: sql<number>`coalesce(sum(${orders.total}), 0)::int`,
          })
          .from(orders)
          .where(summaryOrderWhere),

        this.db
          .select({
            id: orders.id,
            orderNumber: orders.orderNumber,
            status: orders.status,
            buyerName: orders.buyerName,
            buyerEmail: orders.buyerEmail,
            shippingMethod: orders.shippingMethod,
            paymentMethod: orders.paymentMethod,
            subtotal: orders.subtotal,
            discountAmount: orders.discountAmount,
            voucherCode: orders.voucherCode,
            shippingFee: orders.shippingFee,
            total: orders.total,
            paidAt: orders.paidAt,
            createdAt: orders.createdAt,
            saleTypes: sql<
              ProductSaleType[]
            >`coalesce((select json_agg(distinct oi.sale_type) from order_items oi where oi.order_id = ${orders.id}), '[]'::json)`,
          })
          .from(orders)
          .where(detailOrderWhere)
          .orderBy(desc(orders.paidAt), desc(orders.createdAt))
          .limit(DETAIL_ROW_LIMIT + 1),
      ]);

    const detailTruncated = detailRowsRaw.length > DETAIL_ROW_LIMIT;
    const detailRows = detailTruncated
      ? detailRowsRaw.slice(0, DETAIL_ROW_LIMIT)
      : detailRowsRaw;

    const totals: FinancialTotals = totalsRows[0] ?? {
      orderCount: 0,
      subtotal: 0,
      discountAmount: 0,
      shippingFee: 0,
      gatewayFee: 0,
      total: 0,
    };

    const buffer = await buildOrderReportWorkbook({
      window,
      scope,
      saleType,
      printedBy,
      printedAt: new Date(),
      summaryRows,
      variantRows,
      totals,
      detailRows,
      detailTruncated,
    });

    const typeSuffix = saleType ? `-${saleType}` : '';
    const filename = `laporan-pemesanan-${window.startDate}_sd_${window.endDate}${typeSuffix}.xlsx`;

    return { buffer, filename };
  }

  /**
   * Builds the SARGable WHERE clause for order report queries.
   * For realized scopes (`paid_all`, `completed`), filters by `orders.paid_at` (cash basis).
   * For `all`, summary/revenue sheets still count only realized paid orders so cancelled/unpaid
   * rows never inflate revenue, while the detail sheet includes every status in the window.
   */
  private buildOrderWhere(
    window: ReportDateWindow,
    scope: OrderReportScope,
    saleType: ProductSaleType | undefined,
    forSummary: boolean,
  ): SQL {
    const conditions: SQL[] = [];

    if (scope === 'paid_all') {
      conditions.push(inArray(orders.status, PAID_STATUSES));
      conditions.push(gte(orders.paidAt, window.startAt));
      conditions.push(lt(orders.paidAt, window.endExclusive));
    } else if (scope === 'completed') {
      conditions.push(eq(orders.status, 'completed'));
      conditions.push(gte(orders.paidAt, window.startAt));
      conditions.push(lt(orders.paidAt, window.endExclusive));
    } else if (scope === 'pending_payment') {
      conditions.push(eq(orders.status, 'pending_payment'));
      conditions.push(gte(orders.createdAt, window.startAt));
      conditions.push(lt(orders.createdAt, window.endExclusive));
    } else {
      if (forSummary) {
        conditions.push(inArray(orders.status, PAID_STATUSES));
      }
      conditions.push(gte(orders.createdAt, window.startAt));
      conditions.push(lt(orders.createdAt, window.endExclusive));
    }

    if (saleType !== undefined) {
      conditions.push(
        exists(
          this.db
            .select({ present: sql`1` })
            .from(orderItems)
            .where(
              and(
                eq(orderItems.orderId, orders.id),
                eq(orderItems.saleType, saleType),
              ),
            ),
        ),
      );
    }

    return and(...conditions)!;
  }

  private async resolvePrinterName(adminUserId: string): Promise<string> {
    const [admin] = await this.db
      .select({ name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, adminUserId))
      .limit(1);

    if (!admin) {
      return 'Admin';
    }
    const trimmed = admin.name.trim();
    return trimmed.length > 0 ? trimmed : admin.email;
  }
}
