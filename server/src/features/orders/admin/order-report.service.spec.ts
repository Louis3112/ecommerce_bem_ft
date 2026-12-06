import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import {
  buildOrderReportWorkbook,
  formatPeriodTitle,
  formatSummaryItemLabel,
  parseReportWindow,
} from './order-report.service.js';

describe('OrderReportService helpers', () => {
  it('parses valid WIB date windows and rejects invalid ranges', () => {
    const win = parseReportWindow('2026-11-01', '2026-12-31');
    expect(win.dayCount).toBe(61);
    expect(win.startAt.toISOString()).toBe('2026-10-31T17:00:00.000Z');
    expect(win.endExclusive.toISOString()).toBe('2026-12-31T17:00:00.000Z');

    expect(() => parseReportWindow('2026-02-31', '2026-03-01')).toThrow(
      'not a valid calendar date',
    );
    expect(() => parseReportWindow('2026-12-10', '2026-12-01')).toThrow(
      'on or after startDate',
    );
    expect(() => parseReportWindow('2026-01-01', '2027-01-02')).toThrow(
      'cannot exceed 366 days',
    );
  });

  it('formats Indonesian period titles cleanly', () => {
    expect(formatPeriodTitle('2026-11-01', '2026-12-31')).toBe(
      'NOVEMBER - DESEMBER 2026',
    );
    expect(formatPeriodTitle('2026-11-01', '2026-11-30')).toBe('NOVEMBER 2026');
    expect(formatPeriodTitle('2026-12-01', '2027-01-31')).toBe(
      'DESEMBER 2026 - JANUARI 2027',
    );
    expect(formatPeriodTitle('2026-12-05', '2026-12-20')).toBe(
      '5 DES - 20 DES 2026',
    );
    expect(formatPeriodTitle('2026-12-05', '2026-12-05')).toBe(
      '5 DESEMBER 2026',
    );
  });

  it('labels multi-tier product prices without double-counting physical units', () => {
    expect(
      formatSummaryItemLabel(
        'Design Longsleeve',
        150000,
        ['M', 'L'],
        150000,
        false,
      ),
    ).toBe('Design Longsleeve');
    expect(
      formatSummaryItemLabel(
        'Design Workshirt',
        100000,
        ['M', 'L'],
        100000,
        true,
      ),
    ).toBe('Design Workshirt (Standar)');
    expect(
      formatSummaryItemLabel(
        'Design Workshirt',
        110000,
        ['3XL', '4XL'],
        100000,
        true,
      ),
    ).toBe('Design Workshirt (3XL, 4XL)');
  });

  it('builds a valid 3-sheet xlsx workbook with reconciled totals and audit metadata', async () => {
    const window = parseReportWindow('2026-11-01', '2026-12-31');
    const buffer = await buildOrderReportWorkbook({
      window,
      scope: 'paid_all',
      printedBy: 'Louis Nathan',
      printedAt: new Date('2026-12-25T05:00:00.000Z'),
      summaryRows: [
        {
          productName: 'Design Workshirt',
          saleType: 'preorder',
          unitPrice: 100000,
          quantity: 75,
          lineTotal: 7_500_000,
          sizes: ['M', 'L'],
        },
        {
          productName: 'Design Workshirt',
          saleType: 'preorder',
          unitPrice: 110000,
          quantity: 25,
          lineTotal: 2_750_000,
          sizes: ['3XL', '4XL'],
        },
      ],
      variantRows: [
        {
          productName: 'Design Workshirt',
          saleType: 'preorder',
          variantSku: 'WS-3XL',
          color: 'Hitam',
          model: 'Male',
          size: '3XL',
          unitPrice: 110000,
          quantity: 25,
          lineTotal: 2_750_000,
        },
      ],
      totals: {
        orderCount: 10,
        subtotal: 10_250_000,
        discountAmount: 50_000,
        shippingFee: 100_000,
        gatewayFee: 0,
        total: 10_300_000,
      },
      detailRows: [
        {
          orderNumber: 'INV-202612-0001',
          status: 'paid',
          saleTypes: ['preorder'],
          buyerName: 'Budi',
          buyerEmail: 'budi@example.com',
          shippingMethod: 'delivery',
          paymentMethod: 'manual',
          subtotal: 10_250_000,
          discountAmount: 50_000,
          voucherCode: 'HEMAT50',
          shippingFee: 100_000,
          total: 10_300_000,
          paidAt: new Date('2026-12-10T03:00:00.000Z'),
          createdAt: new Date('2026-12-10T02:00:00.000Z'),
        },
      ],
      detailTruncated: false,
    });

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    expect(wb.worksheets.map((ws) => ws.name)).toEqual([
      'Ringkasan Pemesanan',
      'Rekap Varian',
      'Detail Transaksi',
    ]);

    const summary = wb.getWorksheet('Ringkasan Pemesanan')!;
    expect(summary.getCell('A1').value).toBe(
      'RINCIAN PEMESANAN PERIODE NOVEMBER - DESEMBER 2026',
    );
    expect(summary.getCell('A3').value).toBe('Design Workshirt (Standar)');
    expect(summary.getCell('B3').value).toBe('Pre-Order');
    expect(summary.getCell('A4').value).toBe('Design Workshirt (3XL, 4XL)');
    // Total Produk row: 75 + 25 = 100 pcs (never double-counted), unit price column blank.
    expect(summary.getCell('C5').value).toBe(100);
    expect(summary.getCell('D5').value).toBe('');
    expect(summary.getCell('E5').value).toBe(10_250_000);
    // Reconciliation lines: Voucher (-50k), Ongkir (+100k), Total Omzet (10.3M).
    expect(summary.getCell('E6').value).toBe(-50_000);
    expect(summary.getCell('E7').value).toBe(100_000);
    expect(summary.getCell('E8').value).toBe(10_300_000);
    // Audit footer & font
    expect(summary.getCell('A1').font?.name).toBe('Aptos Narrow');
    expect(summary.getCell('A11').text).toContain('Louis Nathan');
  });
});
