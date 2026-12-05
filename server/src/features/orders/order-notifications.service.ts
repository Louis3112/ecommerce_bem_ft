import { MailService } from '@/platform/notifications/mail.service.js';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OrderDto, OrderItemDto } from './dto/order.dto.js';

const RUPIAH = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

/** Size, colour and model in one bracket, skipping whichever ones are absent. */
function variantSuffix(item: OrderItemDto): string {
  const parts = [item.size, item.color, item.model].filter(
    (part): part is string => part !== null && part !== '',
  );

  return parts.length === 0 ? '' : ` (${parts.join(', ')})`;
}

const STATUS_ID: Record<OrderDto['status'], string> = {
  pending_payment: 'menunggu pembayaran',
  paid: 'dibayar',
  processing: 'diproses',
  completed: 'selesai',
  cancelled: 'dibatalkan',
};

/**
 * The store's outbound mail. Plain text on purpose: it reads everywhere, it needs
 * no templating engine, and nothing here is worth an HTML email yet.
 */
@Injectable()
export class OrderNotificationsService {
  constructor(
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  async orderPlaced(order: OrderDto): Promise<void> {
    if (order.buyerEmail !== null) {
      await this.mail.send({
        to: order.buyerEmail,
        subject: `Pesanan ${order.orderNumber} diterima`,
        text: [
          `Terima kasih, ${order.buyerName ?? 'kak'}. Pesananmu sudah kami terima.`,
          '',
          ...this.lines(order),
          '',
          this.fulfilment(order),
          ...this.payment(order),
        ].join('\n'),
      });
    }

    const storeAddress = this.config.get<string>('ADMIN_NOTIFICATION_EMAIL');

    if (storeAddress !== undefined && storeAddress !== '') {
      await this.mail.send({
        to: storeAddress,
        subject: `Pesanan baru ${order.orderNumber} menunggu pembayaran`,
        text: [
          `${order.buyerName ?? 'Pembeli'} (${order.buyerEmail ?? 'tanpa email'}) membuat ${order.orderNumber}.`,
          '',
          ...this.lines(order),
          '',
          this.fulfilment(order),
        ].join('\n'),
      });
    }
  }

  async paymentConfirmed(order: OrderDto): Promise<void> {
    if (order.buyerEmail === null) {
      return;
    }

    await this.mail.send({
      to: order.buyerEmail,
      subject: `Pembayaran ${order.orderNumber} dikonfirmasi`,
      text: [
        `Pembayaranmu untuk ${order.orderNumber} sudah kami terima.`,
        '',
        ...this.lines(order),
        '',
        this.fulfilment(order),
        '',
        ...(order.shippingMethod === 'pickup' && order.pickupCode !== null
          ? [`Kode pengambilanmu: ${order.pickupCode}.`, '']
          : []),
        order.shippingMethod === 'pickup'
          ? 'Tunjukkan kode ini saat mengambil barang di toko fakultas.'
          : 'Kami akan mengirim kabar lagi saat pesananmu dikirim.',
      ].join('\n'),
    });
  }

  async statusChanged(order: OrderDto): Promise<void> {
    if (order.buyerEmail === null) {
      return;
    }

    await this.mail.send({
      to: order.buyerEmail,
      subject: `Pesanan ${order.orderNumber} kini ${STATUS_ID[order.status]}`,
      text: [
        `${order.orderNumber} kini berstatus ${STATUS_ID[order.status]}.`,
        '',
        this.fulfilment(order),
      ].join('\n'),
    });
  }

  async paymentNudge(order: OrderDto, hoursLeft: number): Promise<void> {
    if (order.buyerEmail === null) {
      return;
    }

    await this.mail.send({
      to: order.buyerEmail,
      subject: `Segera bayar ${order.orderNumber} sebelum dibatalkan`,
      text: [
        `${order.orderNumber} belum dibayar dan akan dibatalkan otomatis dalam ${hoursLeft} jam.`,
        '',
        ...this.payment(order),
        '',
        'Kalau sudah transfer, unggah bukti pembayarannya dari halaman pesanan sebelum waktunya habis.',
      ].join('\n'),
    });
  }

  async receiptReceived(order: OrderDto): Promise<void> {
    if (order.buyerEmail === null) {
      return;
    }

    await this.mail.send({
      to: order.buyerEmail,
      subject: `Bukti pembayaran ${order.orderNumber} diterima`,
      text: [
        `Bukti pembayaran untuk ${order.orderNumber} sudah kami terima.`,
        '',
        'Toko akan memeriksanya dan mengonfirmasi pembayaranmu. Tidak perlu kirim ulang kecuali diminta.',
      ].join('\n'),
    });
  }

  /**
   * Tells the buyer their order is gone. Cancelling never touches stock, so
   * there is no release line to walk back.
   */
  async cancelled(order: OrderDto): Promise<void> {
    if (order.buyerEmail === null) {
      return;
    }

    await this.mail.send({
      to: order.buyerEmail,
      subject: `Pesanan ${order.orderNumber} dibatalkan`,
      text: [
        `${order.orderNumber} dibatalkan.`,
        ...(order.cancelledReason === null
          ? []
          : ['', `Alasan: ${order.cancelledReason}`]),
        '',
        'Kalau kamu sudah transfer, uangmu akan dikembalikan oleh toko.',
      ].join('\n'),
    });
  }

  private lines(order: OrderDto): string[] {
    return [
      ...order.items.map(
        (item) =>
          `${item.quantity} x ${item.productName}${variantSuffix(item)} ${RUPIAH.format(item.lineTotal)}`,
      ),
      '',
      `Subtotal: ${RUPIAH.format(order.subtotal)}`,
      ...(order.discountAmount === 0
        ? []
        : [
            `Diskon${order.voucherCode ? ` (${order.voucherCode})` : ''}: -${RUPIAH.format(order.discountAmount)}`,
          ]),
      ...(order.shippingFee === 0
        ? []
        : [`Ongkir: ${RUPIAH.format(order.shippingFee)}`]),
      ...(order.gatewayFee === 0
        ? []
        : [`Biaya layanan: ${RUPIAH.format(order.gatewayFee)}`]),
      `Total: ${RUPIAH.format(order.total)}`,
    ];
  }

  private fulfilment(order: OrderDto): string {
    if (order.shippingMethod === 'pickup') {
      return 'Ambil di toko fakultas. Kami akan memberi tahu saat pesananmu siap.';
    }

    return [
      `Antar ke ${order.deliveryZoneName ?? 'zona yang dipilih'}:`,
      order.recipientName ?? '',
      order.recipientPhone ?? '',
      order.address ?? '',
    ]
      .filter((line) => line !== '')
      .join('\n');
  }

  private payment(order: OrderDto): string[] {
    const instructions = order.paymentInstructions;

    if (instructions === null) {
      return [
        'Detail pembayaran akan dikirim oleh toko secara terpisah.',
        '',
        `Simpan nomor pesananmu: ${order.orderNumber}`,
      ];
    }

    const lines: string[] = [];

    if (
      instructions.bankName &&
      instructions.accountNumber &&
      instructions.accountName
    ) {
      lines.push(
        'Bayar dengan transfer ke:',
        `${instructions.bankName} ${instructions.accountNumber}`,
        `a.n. ${instructions.accountName}`,
      );
    }

    if (instructions.qrisImageUrl) {
      if (lines.length > 0) {
        lines.push(
          '',
          'Atau scan QRIS yang tersedia di halaman detail pesananmu.',
        );
      } else {
        lines.push('Scan QRIS yang tersedia di halaman detail pesananmu.');
      }
    }

    if (instructions.instructions !== undefined) {
      lines.push('', instructions.instructions);
    }

    lines.push(
      '',
      `Cantumkan nomor pesanan (${order.orderNumber}) di berita transfer.`,
    );

    return lines;
  }
}
