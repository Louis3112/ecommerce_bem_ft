import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { HttpStatus, Logger } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { MailService } from '@/platform/notifications/mail.service.js';
import { isUniqueViolation } from '@/platform/database/postgres.errors.js';
import { orders } from '@/platform/database/schema/orders.js';
import { toOrderId } from '@/shared/auth/entity-id.js';
import { OrderExpiryService } from '@/features/orders/order-expiry.service.js';
import { OrdersService } from '@/features/orders/orders.service.js';
import { withUniquePickupCode } from '@/features/orders/admin/orders.service.js';
import { VouchersService } from '@/features/orders/vouchers.service.js';
import { productVariants } from '@/platform/database/schema/product-variants.js';
import { createApi } from './support/api.js';
import {
  clearDatabase,
  closeTestApp,
  createTestApp,
  testApp,
} from './support/app.js';

describe('Orders (e2e)', () => {
  const { server, register, signUp, adminToken, createProduct, tinyPng } =
    createApi(testApp);

  beforeAll(async () => {
    await createTestApp();
  });

  beforeEach(async () => {
    await clearDatabase(testApp.db);
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe('orders', () => {
    /** A published product, a signed in buyer with two of them in the cart. */
    const prepare = async (
      options: {
        stock?: number;
        quantity?: number;
        price?: number;
        model?: string;
      } = {},
    ) => {
      const admin = await adminToken();
      const created = await createProduct(admin, {
        name: 'Order Hoodie',
        basePrice: 149000,
        variants: [
          {
            size: 'L',
            color: 'Black',
            stock: options.stock ?? 5,
            ...(options.price === undefined ? {} : { price: options.price }),
            ...(options.model === undefined ? {} : { model: options.model }),
          },
        ],
      }).expect(HttpStatus.CREATED);

      const variantId = created.body.data.variants[0].id as string;
      const buyer = await signUp({
        email: 'buyer@example.com',
        name: 'Ayu Pratiwi',
      });
      const auth = `Bearer ${buyer.tokens.accessToken}`;

      await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId, quantity: options.quantity ?? 2 })
        .expect(HttpStatus.OK);

      return {
        admin,
        auth,
        variantId,
        productId: created.body.data.id as string,
      };
    };

    const checkout = (
      auth: string,
      body: Record<string, unknown> = {},
      idempotencyKey?: string,
    ) => {
      const req = request(server())
        .post('/orders')
        .set('authorization', auth)
        .send({ shippingMethod: 'pickup', ...body });

      // The second checkout in the idempotency test sends the same key twice;
      // the cart is empty the second time, so only the key saves it.
      return idempotencyKey === undefined
        ? req
        : req.set('idempotency-key', idempotencyKey);
    };

    const stockOf = async (variantId: string): Promise<number> => {
      const [row] = await testApp.db
        .select({ stock: productVariants.stock })
        .from(productVariants)
        .where(eq(productVariants.id, variantId));

      return row?.stock ?? -1;
    };

    it('turns the cart into an order and clears the cart', async () => {
      const { auth, variantId } = await prepare({
        price: 159000,
        model: 'Oversized',
      });

      const response = await checkout(auth, { note: 'Ambil sore' }).expect(
        HttpStatus.CREATED,
      );
      const order = response.body.data;

      expect(order.orderNumber).toMatch(/^INV-\d{6}-\d{4,}$/);
      expect(order).toMatchObject({
        status: 'pending_payment',
        shippingMethod: 'pickup',
        shippingFee: 0,
        subtotal: 318000,
        total: 318000,
        buyerEmail: 'buyer@example.com',
        note: 'Ambil sore',
        paidAt: null,
      });
      expect(order.items).toEqual([
        expect.objectContaining({
          productName: 'Order Hoodie',
          variantSku: 'ORDER-HOODIE-L-BLACK-OVERSIZED',
          size: 'L',
          color: 'Black',
          model: 'Oversized',
          unitPrice: 159000,
          quantity: 2,
          lineTotal: 318000,
        }),
      ]);
      // Unpaid orders carry the transfer details, from the environment.
      expect(order.paymentInstructions).toEqual({
        bankName: 'BCA',
        accountNumber: '1234567890',
        accountName: 'FT UNESA Store',
      });

      const cart = await request(server())
        .get('/cart')
        .set('authorization', auth);

      expect(cart.body.data.itemCount).toBe(0);
      expect(await stockOf(variantId)).toBe(5);
    });

    it('rejects delivery checkout and exposes no delivery-zones routes', async () => {
      const { admin, auth } = await prepare();

      await checkout(auth, { shippingMethod: 'delivery' }).expect(
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
      await request(server())
        .get('/delivery-zones')
        .expect(HttpStatus.NOT_FOUND);
      await request(server())
        .get('/admin/delivery-zones')
        .set('authorization', `Bearer ${admin}`)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('refuses checkout with an empty cart', async () => {
      const buyer = await signUp({ email: 'empty@example.com' });

      const response = await checkout(
        `Bearer ${buyer.tokens.accessToken}`,
      ).expect(HttpStatus.CONFLICT);

      expect(response.body.error.message).toBe('Your cart is empty');
    });

    it('refuses checkout when stock dropped below the cart quantity, naming the SKU', async () => {
      const { admin, auth, productId, variantId } = await prepare({
        stock: 5,
        quantity: 3,
      });

      await request(server())
        .patch(`/admin/products/${productId}/variants/${variantId}`)
        .set('authorization', `Bearer ${admin}`)
        .send({ stock: 1 })
        .expect(HttpStatus.OK);

      const response = await checkout(auth).expect(HttpStatus.CONFLICT);

      expect(response.body.error).toMatchObject({
        code: 'CONFLICT',
        message: 'Some items in the cart are no longer available',
        details: [
          {
            field: 'ORDER-HOODIE-L-BLACK',
            message: 'Only 1 left of Order Hoodie',
          },
        ],
      });
    });

    it('keeps the price it was bought at when the product is re-priced later', async () => {
      const { admin, auth, productId } = await prepare({ price: 159000 });
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      await request(server())
        .patch(`/admin/products/${productId}`)
        .set('authorization', `Bearer ${admin}`)
        .send({ name: 'Renamed Hoodie', basePrice: 199000 })
        .expect(HttpStatus.OK);

      const reread = await request(server())
        .get(`/orders/${order.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(reread.body.data.items[0]).toMatchObject({
        productName: 'Order Hoodie',
        unitPrice: 159000,
      });
      expect(reread.body.data.total).toBe(318000);
    });

    it('lists own orders and hides another account order behind 404', async () => {
      const { auth } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const other = await signUp({ email: 'other@example.com' });
      const otherAuth = `Bearer ${other.tokens.accessToken}`;

      const list = await request(server())
        .get('/orders')
        .set('authorization', auth);

      expect(list.body.data).toHaveLength(1);
      expect(list.body.data[0]).toMatchObject({
        orderNumber: order.orderNumber,
        status: 'pending_payment',
        itemCount: 2,
        total: 298000,
      });

      await request(server())
        .get(`/orders/${order.id}`)
        .set('authorization', otherAuth)
        .expect(HttpStatus.NOT_FOUND);

      expect(
        (await request(server()).get('/orders').set('authorization', otherAuth))
          .body.data,
      ).toEqual([]);
    });

    it('lets the buyer cancel while unpaid, but not a paid order', async () => {
      const { admin, auth } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const adminAuth = `Bearer ${admin}`;

      await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      const refused = await request(server())
        .post(`/orders/${order.id}/cancel`)
        .set('authorization', auth)
        .send({ reason: 'Berubah pikiran' })
        .expect(HttpStatus.CONFLICT);

      expect(refused.body.error.message).toBe(
        'A paid order cannot be cancelled',
      );
    });

    it('mails the buyer and the store on checkout, and the buyer again on confirmation', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const { admin, auth } = await prepare();

      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'buyer@example.com',
          subject: `Pesanan ${order.orderNumber} diterima`,
        }),
      );
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'store@example.com',
          subject: `Pesanan baru ${order.orderNumber} menunggu pembayaran`,
        }),
      );

      // The buyer is told how to pay, from the configured account details.
      // findLast, not find: registration mailed the verification link first.
      const buyerMail = send.mock.calls.findLast(
        (call) => call[0].to === 'buyer@example.com',
      )?.[0];
      expect(buyerMail?.text).toContain('1234567890');
      expect(buyerMail?.text).toContain(order.orderNumber);

      send.mockClear();

      await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', `Bearer ${admin}`)
        .expect(HttpStatus.OK);

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'buyer@example.com',
          subject: `Pembayaran ${order.orderNumber} dikonfirmasi`,
        }),
      );

      send.mockRestore();
    });

    it('cancels an unpaid order and leaves stock alone', async () => {
      const { auth, variantId } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      const cancelled = await request(server())
        .post(`/orders/${order.id}/cancel`)
        .set('authorization', auth)
        .send({ reason: 'Salah ukuran' })
        .expect(HttpStatus.OK);

      expect(cancelled.body.data).toMatchObject({
        status: 'cancelled',
        cancelledReason: 'Salah ukuran',
        paymentInstructions: null,
      });
      expect(await stockOf(variantId)).toBe(5);

      await request(server())
        .post(`/orders/${order.id}/cancel`)
        .set('authorization', auth)
        .send({})
        .expect(HttpStatus.CONFLICT);
    });

    it('confirms once when two admins race, taking stock a single time', async () => {
      const { admin, auth, variantId } = await prepare({
        stock: 5,
        quantity: 2,
      });
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const adminAuth = `Bearer ${admin}`;

      const [first, second] = await Promise.all([
        request(server())
          .post(`/admin/orders/${order.id}/confirm-payment`)
          .set('authorization', adminAuth),
        request(server())
          .post(`/admin/orders/${order.id}/confirm-payment`)
          .set('authorization', adminAuth),
      ]);

      expect([first.status, second.status].sort((a, b) => a - b)).toEqual([
        200, 409,
      ]);
      expect(await stockOf(variantId)).toBe(3);
    });

    it('takes the stock when payment is confirmed, once', async () => {
      const { admin, auth, variantId } = await prepare({
        stock: 5,
        quantity: 2,
      });
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const adminAuth = `Bearer ${admin}`;

      const confirmed = await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(confirmed.body.data).toMatchObject({
        status: 'paid',
        total: 298000,
      });
      expect(confirmed.body.data.paidAt).not.toBeNull();
      expect(await stockOf(variantId)).toBe(3);

      const again = await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.CONFLICT);

      expect(again.body.error.message).toBe(
        'An order that is paid cannot be paid again',
      );
      expect(await stockOf(variantId)).toBe(3);
    });

    it('refuses confirmation when the line sold out meanwhile, and changes nothing', async () => {
      const { admin, auth, productId, variantId } = await prepare({
        stock: 5,
        quantity: 2,
      });
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const adminAuth = `Bearer ${admin}`;

      await request(server())
        .patch(`/admin/products/${productId}/variants/${variantId}`)
        .set('authorization', adminAuth)
        .send({ stock: 1 })
        .expect(HttpStatus.OK);

      const refused = await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.CONFLICT);

      expect(refused.body.error.details).toEqual([
        expect.objectContaining({ field: 'ORDER-HOODIE-L-BLACK' }),
      ]);

      // The whole confirmation rolled back: still unpaid, stock untouched.
      const stillPending = await request(server())
        .get(`/orders/${order.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(stillPending.body.data.status).toBe('pending_payment');
      expect(await stockOf(variantId)).toBe(1);
    });

    it('cancels a paid order, restores ready-stock inventory, clears pickup code, and preserves paidAt', async () => {
      const { admin, auth, variantId } = await prepare({
        stock: 5,
        quantity: 2,
      });
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const adminAuth = `Bearer ${admin}`;

      const paid = (
        await request(server())
          .post(`/admin/orders/${order.id}/confirm-payment`)
          .set('authorization', adminAuth)
          .expect(HttpStatus.OK)
      ).body.data;

      expect(await stockOf(variantId)).toBe(3);
      expect(paid.pickupCode).toMatch(/^[A-Z0-9]{6}$/);

      const cancelled = (
        await request(server())
          .post(`/admin/orders/${order.id}/cancel`)
          .set('authorization', adminAuth)
          .send({ reason: 'Barang rusak saat dikemas' })
          .expect(HttpStatus.OK)
      ).body.data;

      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.cancelledReason).toBe('Barang rusak saat dikemas');
      expect(cancelled.paidAt).toBe(paid.paidAt);
      expect(cancelled.pickupCode).toBeNull();
      expect(await stockOf(variantId)).toBe(5);

      // The cleared pickup code can no longer complete the order at the counter.
      await request(server())
        .post('/admin/orders/verify-pickup')
        .set('authorization', adminAuth)
        .send({ orderNumber: order.orderNumber, pickupCode: paid.pickupCode })
        .expect(HttpStatus.NOT_FOUND);

      // Cancelling a second time is rejected and never double-restocks.
      await request(server())
        .post(`/admin/orders/${order.id}/cancel`)
        .set('authorization', adminAuth)
        .send({ reason: 'Coba batalkan lagi' })
        .expect(HttpStatus.CONFLICT);

      expect(await stockOf(variantId)).toBe(5);
    });

    it('cancels a processing order, restores stock once, and keeps pre-order stock untouched', async () => {
      const { admin, auth, variantId } = await prepare({
        stock: 4,
        quantity: 1,
      });
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const adminAuth = `Bearer ${admin}`;

      await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      await request(server())
        .patch(`/admin/orders/${order.id}/status`)
        .set('authorization', adminAuth)
        .send({ status: 'processing' })
        .expect(HttpStatus.OK);

      expect(await stockOf(variantId)).toBe(3);

      const cancelled = (
        await request(server())
          .post(`/admin/orders/${order.id}/cancel`)
          .set('authorization', adminAuth)
          .send({ reason: 'Pembeli mengajukan pembatalan' })
          .expect(HttpStatus.OK)
      ).body.data;

      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.pickupCode).toBeNull();
      expect(await stockOf(variantId)).toBe(4);

      // Pre-order items never consumed warehouse stock and must not be restocked.
      const poProduct = (
        await request(server())
          .post('/admin/products')
          .set('authorization', adminAuth)
          .send({
            name: 'Jacket PO Cancel Test',
            basePrice: 150000,
            status: 'published',
            saleType: 'preorder',
            preorderEndsAt: new Date(
              Date.now() + 7 * 24 * 60 * 60 * 1000,
            ).toISOString(),
            variants: [{ size: 'M', color: 'Hitam', stock: 0 }],
          })
          .expect(HttpStatus.CREATED)
      ).body.data;
      const poVariantId = poProduct.variants[0].id as string;

      await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId: poVariantId, quantity: 3 })
        .expect(HttpStatus.OK);

      const poOrder = (await checkout(auth).expect(HttpStatus.CREATED)).body
        .data;

      await request(server())
        .post(`/admin/orders/${poOrder.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      await request(server())
        .post(`/admin/orders/${poOrder.id}/cancel`)
        .set('authorization', adminAuth)
        .send({ reason: 'Vendor produksi batal' })
        .expect(HttpStatus.OK);

      expect(await stockOf(poVariantId)).toBe(0);
    });

    it('walks paid to processing to completed, and stops there', async () => {
      const { admin, auth } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const adminAuth = `Bearer ${admin}`;

      // A pending order cannot jump ahead.
      await request(server())
        .patch(`/admin/orders/${order.id}/status`)
        .set('authorization', adminAuth)
        .send({ status: 'processing' })
        .expect(HttpStatus.CONFLICT);

      await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      for (const status of ['processing', 'completed']) {
        const advanced = await request(server())
          .patch(`/admin/orders/${order.id}/status`)
          .set('authorization', adminAuth)
          .send({ status })
          .expect(HttpStatus.OK);

        expect(advanced.body.data.status).toBe(status);
      }

      await request(server())
        .patch(`/admin/orders/${order.id}/status`)
        .set('authorization', adminAuth)
        .send({ status: 'processing' })
        .expect(HttpStatus.CONFLICT);
    });

    it('moves only paid orders to processing in one bulk batch', async () => {
      const { admin, auth, variantId } = await prepare({
        stock: 10,
        quantity: 1,
      });
      const adminAuth = `Bearer ${admin}`;

      // Order 1: paid -> should become processing.
      const paidOne = (await checkout(auth).expect(HttpStatus.CREATED)).body
        .data;
      await request(server())
        .post(`/admin/orders/${paidOne.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      // Order 2: paid -> should become processing.
      await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId, quantity: 1 })
        .expect(HttpStatus.OK);
      const paidTwo = (await checkout(auth).expect(HttpStatus.CREATED)).body
        .data;
      await request(server())
        .post(`/admin/orders/${paidTwo.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      // Order 3: pending_payment -> must stay pending_payment.
      await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId, quantity: 1 })
        .expect(HttpStatus.OK);
      const pending = (await checkout(auth).expect(HttpStatus.CREATED)).body
        .data;

      // Buyers cannot invoke bulk processing.
      await request(server())
        .post('/admin/orders/process-all-paid')
        .set('authorization', auth)
        .expect(HttpStatus.FORBIDDEN);

      const bulk = await request(server())
        .post('/admin/orders/process-all-paid')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(bulk.body.data).toEqual({ processedCount: 2 });

      for (const id of [paidOne.id, paidTwo.id]) {
        const res = await request(server())
          .get(`/admin/orders/${id}`)
          .set('authorization', adminAuth)
          .expect(HttpStatus.OK);
        expect(res.body.data.status).toBe('processing');
      }

      const stillPending = await request(server())
        .get(`/admin/orders/${pending.id}`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);
      expect(stillPending.body.data.status).toBe('pending_payment');

      // Calling again when no paid orders remain is a clean no-op.
      const repeat = await request(server())
        .post('/admin/orders/process-all-paid')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);
      expect(repeat.body.data).toEqual({ processedCount: 0 });
    });

    it('lists and searches orders for the store, and refuses a buyer', async () => {
      const { admin, auth } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const adminAuth = `Bearer ${admin}`;

      const all = await request(server())
        .get('/admin/orders')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(all.body.meta.total).toBe(1);

      const byNumber = await request(server())
        .get(`/admin/orders?search=${order.orderNumber}`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(byNumber.body.data[0].orderNumber).toBe(order.orderNumber);

      const byBuyer = await request(server())
        .get('/admin/orders?search=buyer@example.com')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(byBuyer.body.meta.total).toBe(1);

      const byStatus = await request(server())
        .get('/admin/orders?status=paid')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(byStatus.body.meta.total).toBe(0);

      await request(server())
        .get('/admin/orders')
        .set('authorization', auth)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('mails the buyer when they cancel their own order', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const { auth } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      send.mockClear();

      await request(server())
        .post(`/orders/${order.id}/cancel`)
        .set('authorization', auth)
        .send({ reason: 'Salah ukuran' })
        .expect(HttpStatus.OK);

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'buyer@example.com',
          subject: `Pesanan ${order.orderNumber} dibatalkan`,
        }),
      );

      const mail = send.mock.calls.find(
        (call) => call[0].to === 'buyer@example.com',
      )?.[0];
      expect(mail?.text).toContain('Salah ukuran');

      send.mockRestore();
    });

    it('expires an unpaid order by age but leaves paid ones alone', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const { admin, auth, variantId } = await prepare({
        stock: 9,
        quantity: 2,
      });
      const adminAuth = `Bearer ${admin}`;

      const addToCart = () =>
        request(server())
          .post('/cart/items')
          .set('authorization', auth)
          .send({ variantId, quantity: 2 })
          .expect(HttpStatus.OK);

      // Checkout empties the cart, so each order needs its own refill first.
      const stale = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      await addToCart();
      const fresh = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      await addToCart();
      const toPay = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      await request(server())
        .post(`/admin/orders/${toPay.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      // Only the old unpaid order reads as older than the 24 hour window.
      await testApp.db
        .update(orders)
        .set({ createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) })
        .where(eq(orders.id, stale.id));
      await testApp.db
        .update(orders)
        .set({ createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) })
        .where(eq(orders.id, toPay.id));

      send.mockClear();

      const expiry = testApp.app.get(OrderExpiryService);
      const expired = await expiry.expireUnpaidOrders();

      expect(expired).toBe(1);

      const cancelled = await request(server())
        .get(`/orders/${stale.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(cancelled.body.data.status).toBe('cancelled');
      expect(cancelled.body.data.cancelledReason).toContain('24 jam');

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'buyer@example.com',
          subject: `Pesanan ${stale.orderNumber} dibatalkan`,
        }),
      );

      // The fresh order is untouched; the paid one is old but no longer waiting.
      for (const id of [fresh.id, toPay.id]) {
        const kept = await request(server())
          .get(`/orders/${id}`)
          .set('authorization', auth)
          .expect(HttpStatus.OK);

        expect(kept.body.data.status).not.toBe('cancelled');
      }

      send.mockRestore();
    });

    it('never confirms an order the sweep cancelled', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const { admin, auth, variantId } = await prepare({
        stock: 9,
        quantity: 2,
      });
      const adminAuth = `Bearer ${admin}`;
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      expect(await stockOf(variantId)).toBe(9);

      // Aged past the 24 hour window so the sweep cancels it before payment arrives.
      await testApp.db
        .update(orders)
        .set({
          createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
        })
        .where(eq(orders.id, order.id));

      const expiry = testApp.app.get(OrderExpiryService);
      expect(await expiry.expireUnpaidOrders()).toBe(1);

      const swept = await request(server())
        .get(`/orders/${order.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(swept.body.data.status).toBe('cancelled');

      // Money arriving after this point is refunded by hand: an out-of-band
      // admin refund, no system feature. Confirming would resurrect the order.
      const refused = await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.CONFLICT);

      expect(refused.body.error.message).toBe(
        'An order that is cancelled cannot be paid again',
      );

      const kept = await request(server())
        .get(`/admin/orders/${order.id}`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(kept.body.data).toMatchObject({
        status: 'cancelled',
        paidAt: null,
      });
      expect(await stockOf(variantId)).toBe(9);

      send.mockRestore();
    });

    it('lets the admin read and change the expiry window', async () => {
      const admin = await adminToken();
      const adminAuth = `Bearer ${admin}`;

      // No rows yet: the effective values are the env fallbacks.
      const defaults = await request(server())
        .get('/admin/settings')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(defaults.body.data).toEqual({
        unpaidOrderTtlHours: 24,
        passwordResetTtlMinutes: 60,
        paymentProviders: ['manual'],
        checkoutEnabled: true,
        requireEmailVerification: true,
        manualEnabled: true,
        manualBankName: 'BCA',
        manualAccountNumber: '1234567890',
        manualAccountName: 'FT UNESA Store',
        manualQrisUrl: null,
        pickupLocation: null,
        pickupHours: null,
      });

      // Partial update: only the field sent is written.
      const updated = await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ unpaidOrderTtlHours: 48 })
        .expect(HttpStatus.OK);

      expect(updated.body.data).toMatchObject({
        unpaidOrderTtlHours: 48,
        passwordResetTtlMinutes: 60,
        paymentProviders: ['manual'],
        checkoutEnabled: true,
        requireEmailVerification: true,
        manualEnabled: true,
      });

      const reread = await request(server())
        .get('/admin/settings')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(reread.body.data.unpaidOrderTtlHours).toBe(48);

      // Out of range is a 422, not a silent clamp.
      await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ unpaidOrderTtlHours: 0 })
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);

      // A buyer cannot read or write settings.
      const buyer = await signUp({ email: 'settings-buyer@example.com' });
      const buyerAuth = `Bearer ${buyer.tokens.accessToken}`;

      await request(server())
        .get('/admin/settings')
        .set('authorization', buyerAuth)
        .expect(HttpStatus.FORBIDDEN);

      await request(server())
        .patch('/admin/settings')
        .set('authorization', buyerAuth)
        .send({ unpaidOrderTtlHours: 12 })
        .expect(HttpStatus.FORBIDDEN);
    });

    it('reads mixed settings without unknown-setting warnings', async () => {
      const admin = await adminToken();
      const adminAuth = `Bearer ${admin}`;
      const product = await createProduct(admin).expect(HttpStatus.CREATED);
      const variantId = product.body.data.variants[0].id as string;
      const registered = await register().expect(HttpStatus.CREATED);
      const buyerAuth = `Bearer ${registered.body.data.tokens.accessToken as string}`;

      await request(server())
        .post('/cart/items')
        .set('authorization', buyerAuth)
        .send({ variantId, quantity: 1 })
        .expect(HttpStatus.OK);

      await checkout(buyerAuth, { paymentMethod: 'manual' }).expect(
        HttpStatus.FORBIDDEN,
      );

      const stored = {
        passwordResetTtlMinutes: 120,
        requireEmailVerification: false,
        paymentProviders: ['manual'],
        manualBankName: 'Bank Uji',
        manualAccountNumber: '0012345678',
        manualAccountName: 'SIMBA Uji',
      };

      const partial = await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send(stored)
        .expect(HttpStatus.OK);
      expect(partial.body.data).toMatchObject({
        ...stored,
        unpaidOrderTtlHours: 24,
      });

      await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ unpaidOrderTtlHours: 48 })
        .expect(HttpStatus.OK);

      const warn = vi.spyOn(Logger.prototype, 'warn');
      try {
        const reread = await request(server())
          .get('/admin/settings')
          .set('authorization', adminAuth)
          .expect(HttpStatus.OK);
        expect(reread.body.data).toMatchObject({
          ...stored,
          unpaidOrderTtlHours: 48,
        });
        expect(warn).not.toHaveBeenCalledWith(
          expect.stringContaining('Ignoring unknown setting'),
        );
      } finally {
        warn.mockRestore();
      }

      const providers = await request(server())
        .get('/payments/providers')
        .expect(HttpStatus.OK);
      expect(providers.body.data).toEqual({
        providers: ['manual'],
      });

      const order = await checkout(buyerAuth, {
        paymentMethod: 'manual',
      }).expect(HttpStatus.CREATED);
      expect(order.body.data).toMatchObject({
        paymentMethod: 'manual',
        paymentInstructions: {
          bankName: 'Bank Uji',
          accountNumber: '0012345678',
          accountName: 'SIMBA Uji',
        },
      });
    });

    it('uploads, replaces, exposes, and removes the manual QRIS image', async () => {
      const { admin, auth: buyerAuth } = await prepare({
        stock: 5,
        quantity: 1,
      });
      const adminAuth = `Bearer ${admin}`;
      const pngBytes = Buffer.from(
        '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
        'hex',
      );

      await request(server())
        .post('/admin/settings/qris')
        .set('authorization', buyerAuth)
        .attach('file', pngBytes, {
          filename: 'qris.png',
          contentType: 'image/png',
        })
        .expect(HttpStatus.FORBIDDEN);

      const uploaded = await request(server())
        .post('/admin/settings/qris')
        .set('authorization', adminAuth)
        .attach('file', pngBytes, {
          filename: 'qris.png',
          contentType: 'image/png',
        })
        .expect(HttpStatus.CREATED);

      const firstUrl: string = uploaded.body.data.manualQrisUrl;
      expect(firstUrl).toMatch(/\/uploads\/settings\/qris-.+\.png$/);

      const order = await checkout(buyerAuth, {
        paymentMethod: 'manual',
      }).expect(HttpStatus.CREATED);
      expect(order.body.data.paymentInstructions).toMatchObject({
        qrisImageUrl: firstUrl,
      });

      const replaced = await request(server())
        .post('/admin/settings/qris')
        .set('authorization', adminAuth)
        .attach('file', pngBytes, {
          filename: 'qris-v2.png',
          contentType: 'image/png',
        })
        .expect(HttpStatus.CREATED);
      expect(replaced.body.data.manualQrisUrl).not.toBe(firstUrl);

      const removed = await request(server())
        .delete('/admin/settings/qris')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);
      expect(removed.body.data.manualQrisUrl).toBeNull();

      const reread = await request(server())
        .get(`/orders/${order.body.data.id}`)
        .set('authorization', buyerAuth)
        .expect(HttpStatus.OK);
      expect(
        reread.body.data.paymentInstructions?.qrisImageUrl,
      ).toBeUndefined();
    });

    it('publishes pickup location and hours to buyers, and clears them', async () => {
      const admin = await adminToken();
      const adminAuth = `Bearer ${admin}`;

      const saved = await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({
          pickupLocation: 'Gedung A1 Fakultas Teknik UNESA, Ketintang',
          pickupHours: 'Senin-Jumat 08.00-16.00 WIB',
        })
        .expect(HttpStatus.OK);

      expect(saved.body.data).toMatchObject({
        pickupLocation: 'Gedung A1 Fakultas Teknik UNESA, Ketintang',
        pickupHours: 'Senin-Jumat 08.00-16.00 WIB',
      });

      // The status route is public: no token, same values.
      const status = await request(server())
        .get('/store/status')
        .expect(HttpStatus.OK);

      expect(status.body.data).toMatchObject({
        pickupLocation: 'Gedung A1 Fakultas Teknik UNESA, Ketintang',
        pickupHours: 'Senin-Jumat 08.00-16.00 WIB',
      });

      // Free text is still bounded by the column.
      await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ pickupLocation: 'x'.repeat(501) })
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);

      // Empty clears; the public status reports null, not an empty string.
      const cleared = await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ pickupLocation: '', pickupHours: '' })
        .expect(HttpStatus.OK);

      expect(cleared.body.data).toMatchObject({
        pickupLocation: null,
        pickupHours: null,
      });

      const after = await request(server())
        .get('/store/status')
        .expect(HttpStatus.OK);

      expect(after.body.data).toMatchObject({
        pickupLocation: null,
        pickupHours: null,
      });

      // Whitespace is padding, not content: it clears the field like "" does.
      const padded = await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ pickupLocation: '   ', pickupHours: '  ' })
        .expect(HttpStatus.OK);

      expect(padded.body.data).toMatchObject({
        pickupLocation: null,
        pickupHours: null,
      });

      const trimmed = await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ pickupLocation: '  Gedung A1  ', pickupHours: ' 08.00-16.00 ' })
        .expect(HttpStatus.OK);

      expect(trimmed.body.data).toMatchObject({
        pickupLocation: 'Gedung A1',
        pickupHours: '08.00-16.00',
      });
    });

    it('expires on the admin window, not the env default', async () => {
      const { admin, auth, variantId } = await prepare({
        stock: 9,
        quantity: 2,
      });
      const adminAuth = `Bearer ${admin}`;

      await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ unpaidOrderTtlHours: 1 })
        .expect(HttpStatus.OK);

      await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId, quantity: 2 })
        .expect(HttpStatus.OK);

      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      await testApp.db
        .update(orders)
        .set({ createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) })
        .where(eq(orders.id, order.id));

      const expiry = testApp.app.get(OrderExpiryService);
      const expired = await expiry.expireUnpaidOrders();

      // Two hours old beats a one hour window, but not the 24 hour default.
      expect(expired).toBe(1);

      const cancelled = await request(server())
        .get(`/orders/${order.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(cancelled.body.data.status).toBe('cancelled');
    });

    it('returns one order when the same idempotency key races', async () => {
      const { auth } = await prepare({ stock: 9, quantity: 2 });
      const key = 'c4d1e2f3-4a5b-4c6d-8e9f-0a1b2c3d4e5f';

      const [first, second] = await Promise.all([
        checkout(auth, {}, key),
        checkout(auth, {}, key),
      ]);

      expect(first.status).toBe(HttpStatus.CREATED);
      expect([HttpStatus.CREATED, HttpStatus.CONFLICT]).toContain(
        second.status,
      );

      const listed = await request(server())
        .get('/orders')
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(listed.body.data).toHaveLength(1);
    });

    it('returns the first order when the same idempotency key is retried', async () => {
      const { auth } = await prepare({ stock: 9, quantity: 2 });
      const key = 'b3f0c2a1-4d5e-4f6a-8b9c-0d1e2f3a4b5c';

      const first = await checkout(auth, {}, key).expect(HttpStatus.CREATED);

      // The cart is empty now; without the key this would be a 409.
      const retry = await checkout(auth, {}, key).expect(HttpStatus.CREATED);

      expect(retry.body.data.id).toBe(first.body.data.id);
      expect(retry.body.data.orderNumber).toBe(first.body.data.orderNumber);

      // One order exists, not two.
      const listed = await request(server())
        .get('/orders')
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(listed.body.data).toHaveLength(1);
    });

    it('accepts a receipt while unpaid, replaces on re-upload, refuses after', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const { admin, auth } = await prepare();
      const adminAuth = `Bearer ${admin}`;
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      send.mockClear();

      const first = await request(server())
        .post(`/orders/${order.id}/receipt`)
        .set('authorization', auth)
        .attach('file', tinyPng(), 'bukti.png')
        .expect(HttpStatus.CREATED);

      expect(first.body.data.receiptUrl).toContain('/uploads/receipts/');
      expect(first.body.data.receiptUploadedAt).not.toBeNull();

      // The buyer is told the proof landed.
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'buyer@example.com',
          subject: `Bukti pembayaran ${order.orderNumber} diterima`,
        }),
      );

      // The stored bytes are the uploaded bytes: evidence, not a recompress.
      const fetched = await request(server()).get(
        new URL(first.body.data.receiptUrl).pathname,
      );
      expect(fetched.status).toBe(HttpStatus.OK);
      expect(Buffer.from(fetched.body).equals(tinyPng())).toBe(true);

      // Re-uploading replaces: one URL, the latest bytes.
      const second = await request(server())
        .post(`/orders/${order.id}/receipt`)
        .set('authorization', auth)
        .attach('file', tinyPng(), 'bukti-lagi.png')
        .expect(HttpStatus.CREATED);

      expect(second.body.data.receiptUrl).not.toBe(first.body.data.receiptUrl);

      // A receipt on a paid order answers a question nobody asked.
      await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      await request(server())
        .post(`/orders/${order.id}/receipt`)
        .set('authorization', auth)
        .attach('file', tinyPng(), 'telat.png')
        .expect(HttpStatus.CONFLICT);

      // Another account's order reads as missing, not forbidden.
      const stranger = await signUp({ email: 'stranger@example.com' });

      await request(server())
        .post(`/orders/${order.id}/receipt`)
        .set('authorization', `Bearer ${stranger.tokens.accessToken}`)
        .attach('file', tinyPng(), 'bukti.png')
        .expect(HttpStatus.NOT_FOUND);

      send.mockRestore();
    });

    it('refuses a non-image as a receipt', async () => {
      const { auth } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      await request(server())
        .post(`/orders/${order.id}/receipt`)
        .set('authorization', auth)
        .attach('file', Buffer.from('bukan gambar'), 'bukti.txt')
        .expect(HttpStatus.UNSUPPORTED_MEDIA_TYPE);
    });

    it('mints a pickup code at confirmation and emails it to the buyer', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const { admin, auth } = await prepare({
        stock: 9,
        quantity: 2,
      });
      const adminAuth = `Bearer ${admin}`;

      const pickup = (await checkout(auth).expect(HttpStatus.CREATED)).body
        .data;
      expect(pickup.pickupCode).toBeNull();

      send.mockClear();

      const confirmedPickup = (
        await request(server())
          .post(`/admin/orders/${pickup.id}/confirm-payment`)
          .set('authorization', adminAuth)
          .expect(HttpStatus.OK)
      ).body.data;

      expect(confirmedPickup.pickupCode).toMatch(
        /^[BCDFGHJKMPQRSTVWXYZ23456789]{6}$/,
      );

      const pickupMail = send.mock.calls.find(
        (call) =>
          call[0].to === 'buyer@example.com' &&
          call[0].subject.includes('dikonfirmasi'),
      )?.[0];
      expect(pickupMail?.text).toContain(confirmedPickup.pickupCode);

      send.mockRestore();
    });

    it('never hands out the same pickup code twice', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const { admin, auth, variantId } = await prepare({
        stock: 40,
        quantity: 1,
      });
      const adminAuth = `Bearer ${admin}`;
      const codes: string[] = [];

      for (let index = 0; index < 6; index += 1) {
        // Checkout empties the cart, so every order needs its own line.
        await request(server())
          .post('/cart/items')
          .set('authorization', auth)
          .send({ variantId, quantity: 1 })
          .expect(HttpStatus.OK);

        const order = (await checkout(auth).expect(HttpStatus.CREATED)).body
          .data;

        const confirmed = (
          await request(server())
            .post(`/admin/orders/${order.id}/confirm-payment`)
            .set('authorization', adminAuth)
            .expect(HttpStatus.OK)
        ).body.data;

        codes.push(confirmed.pickupCode);
      }

      expect(codes).toHaveLength(6);
      expect(new Set(codes).size).toBe(6);

      for (const code of codes) {
        expect(code).toMatch(/^[BCDFGHJKMPQRSTVWXYZ23456789]{6}$/);
      }

      // The generator is not what keeps the codes apart, the column is.
      const clash = await testApp.db
        .update(orders)
        .set({ pickupCode: codes[0] })
        .where(eq(orders.pickupCode, codes[1]))
        .then(
          () => null,
          (error: unknown) => error,
        );

      expect(isUniqueViolation(clash)).toBe(true);

      send.mockRestore();
    });

    it('retries a pickup code the table already holds, in the same transaction', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const { admin, auth, variantId } = await prepare({
        stock: 6,
        quantity: 1,
      });
      const adminAuth = `Bearer ${admin}`;
      const addToCart = () =>
        request(server())
          .post('/cart/items')
          .set('authorization', auth)
          .send({ variantId, quantity: 1 })
          .expect(HttpStatus.OK);

      const first = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const taken = (
        await request(server())
          .post(`/admin/orders/${first.id}/confirm-payment`)
          .set('authorization', adminAuth)
          .expect(HttpStatus.OK)
      ).body.data.pickupCode as string;

      await addToCart();
      const second = (await checkout(auth).expect(HttpStatus.CREATED)).body
        .data;

      // Two mints spend the code already in the table, the third is free.
      // The retry only works if each attempt is rolled back on its own.
      const fresh = taken === '222222' ? '333333' : '222222';
      const minted: string[] = [];
      const mint = (): string => {
        const code = minted.length < 2 ? taken : fresh;
        minted.push(code);
        return code;
      };

      await testApp.db.transaction(async (tx) => {
        const rows = await withUniquePickupCode(
          (code) =>
            tx.transaction((savepoint) =>
              savepoint
                .update(orders)
                .set({
                  status: 'paid',
                  paidAt: new Date(),
                  pickupCode: code,
                  updatedAt: new Date(),
                })
                .where(
                  and(
                    eq(orders.id, second.id),
                    eq(orders.status, 'pending_payment'),
                  ),
                )
                .returning({ id: orders.id }),
            ),
          mint,
        );

        expect(rows).toHaveLength(1);
      });

      expect(minted).toEqual([taken, taken, fresh]);

      const [stored] = await testApp.db
        .select({ pickupCode: orders.pickupCode, status: orders.status })
        .from(orders)
        .where(eq(orders.id, second.id));

      expect(stored).toEqual({ pickupCode: fresh, status: 'paid' });

      send.mockRestore();
    });

    it('nudges before the window ends, once, and never with a receipt', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const { auth, variantId } = await prepare({
        stock: 9,
        quantity: 2,
      });

      const addToCart = () =>
        request(server())
          .post('/cart/items')
          .set('authorization', auth)
          .send({ variantId, quantity: 2 })
          .expect(HttpStatus.OK);

      // The window is 24h and the nudge fires 2h before it ends, so 23h old
      // is due while 1h old is not.
      const due = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      await addToCart();
      const early = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      await addToCart();
      const withReceipt = (await checkout(auth).expect(HttpStatus.CREATED)).body
        .data;

      await request(server())
        .post(`/orders/${withReceipt.id}/receipt`)
        .set('authorization', auth)
        .attach('file', tinyPng(), 'bukti.png')
        .expect(HttpStatus.CREATED);

      await testApp.db
        .update(orders)
        .set({ createdAt: new Date(Date.now() - 23 * 60 * 60 * 1000) })
        .where(eq(orders.id, due.id));
      await testApp.db
        .update(orders)
        .set({ createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000) })
        .where(eq(orders.id, early.id));
      await testApp.db
        .update(orders)
        .set({ createdAt: new Date(Date.now() - 23 * 60 * 60 * 1000) })
        .where(eq(orders.id, withReceipt.id));

      send.mockClear();

      const expiry = testApp.app.get(OrderExpiryService);
      await expiry.expireUnpaidOrders();

      // Only the due order without a receipt is reminded, and only once.
      const nudges = send.mock.calls.filter((call) =>
        call[0].subject.includes('sebelum dibatalkan'),
      );
      expect(nudges).toHaveLength(1);
      expect(nudges[0]?.[0].to).toBe('buyer@example.com');
      expect(nudges[0]?.[0].text).toContain(due.orderNumber);
      expect(nudges[0]?.[0].text).toContain('2 jam');

      await expiry.expireUnpaidOrders();

      expect(
        send.mock.calls.filter((call) =>
          call[0].subject.includes('sebelum dibatalkan'),
        ),
      ).toHaveLength(1);

      send.mockRestore();
    });

    it('offers manual by default, freezes the method, refuses disabled ones', async () => {
      const { admin, auth, variantId } = await prepare({
        stock: 9,
        quantity: 2,
      });
      const adminAuth = `Bearer ${admin}`;

      // Public: the checkout form reads this before any session exists.
      const providers = await request(server())
        .get('/payments/providers')
        .expect(HttpStatus.OK);

      expect(providers.body.data).toEqual({ providers: ['manual'] });

      // Omitted means manual, frozen onto the order.
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      expect(order.paymentMethod).toBe('manual');
      expect(order.paymentReference).toBeNull();
      expect(order.paymentInstructions).toEqual({
        bankName: 'BCA',
        accountNumber: '1234567890',
        accountName: 'FT UNESA Store',
      });

      // An unknown provider is a 400, not a silent manual.
      await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId, quantity: 2 })
        .expect(HttpStatus.OK);

      await checkout(auth, { paymentMethod: 'xendit' }).expect(
        HttpStatus.BAD_REQUEST,
      );

      // Enabling a name is just settings; checkout accepts it at once, and
      // the transfer details disappear for non-manual orders.
      await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ paymentProviders: ['manual', 'xendit'] })
        .expect(HttpStatus.OK);

      const gatewayOrder = (
        await checkout(auth, { paymentMethod: 'xendit' }).expect(
          HttpStatus.CREATED,
        )
      ).body.data;

      expect(gatewayOrder.paymentMethod).toBe('xendit');
      expect(gatewayOrder.paymentInstructions).toBeNull();

      // Switching the gateway back off stops new orders, old ones keep theirs.
      await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ paymentProviders: ['manual'] })
        .expect(HttpStatus.OK);

      await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId, quantity: 2 })
        .expect(HttpStatus.OK);

      await checkout(auth, { paymentMethod: 'xendit' }).expect(
        HttpStatus.BAD_REQUEST,
      );

      const reread = await request(server())
        .get(`/orders/${gatewayOrder.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(reread.body.data.paymentMethod).toBe('xendit');
    });

    it('verifies a pickup code once, then stops matching', async () => {
      const { admin, auth } = await prepare();
      const adminAuth = `Bearer ${admin}`;
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      const confirmed = (
        await request(server())
          .post(`/admin/orders/${order.id}/confirm-payment`)
          .set('authorization', adminAuth)
          .expect(HttpStatus.OK)
      ).body.data;

      // Wrong code and wrong number share one 404: nothing is probeable.
      await request(server())
        .post('/admin/orders/verify-pickup')
        .set('authorization', adminAuth)
        .send({ orderNumber: order.orderNumber, pickupCode: 'WRONG1' })
        .expect(HttpStatus.NOT_FOUND);

      await request(server())
        .post('/admin/orders/verify-pickup')
        .set('authorization', adminAuth)
        .send({
          orderNumber: 'INV-200001-0000',
          pickupCode: confirmed.pickupCode,
        })
        .expect(HttpStatus.NOT_FOUND);

      // Lowercase codes verify: the counter retypes off a phone screen.
      const completed = (
        await request(server())
          .post('/admin/orders/verify-pickup')
          .set('authorization', adminAuth)
          .send({
            orderNumber: order.orderNumber,
            pickupCode: confirmed.pickupCode.toLowerCase(),
          })
          .expect(HttpStatus.OK)
      ).body.data;

      expect(completed.status).toBe('completed');

      // A completed order no longer matches: the code is single use by state.
      await request(server())
        .post('/admin/orders/verify-pickup')
        .set('authorization', adminAuth)
        .send({
          orderNumber: order.orderNumber,
          pickupCode: confirmed.pickupCode,
        })
        .expect(HttpStatus.NOT_FOUND);

      // A buyer cannot run the counter.
      const stranger = await signUp({ email: 'counter@example.com' });

      await request(server())
        .post('/admin/orders/verify-pickup')
        .set('authorization', `Bearer ${stranger.tokens.accessToken}`)
        .send({
          orderNumber: order.orderNumber,
          pickupCode: confirmed.pickupCode,
        })
        .expect(HttpStatus.FORBIDDEN);
    });

    it('verifies a pickup code while the order is in processing status and normalizes lowercase order numbers', async () => {
      const { admin, auth } = await prepare();
      const adminAuth = `Bearer ${admin}`;
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      const confirmed = (
        await request(server())
          .post(`/admin/orders/${order.id}/confirm-payment`)
          .set('authorization', adminAuth)
          .expect(HttpStatus.OK)
      ).body.data;

      await request(server())
        .patch(`/admin/orders/${order.id}/status`)
        .set('authorization', adminAuth)
        .send({ status: 'processing' })
        .expect(HttpStatus.OK);

      const completed = (
        await request(server())
          .post('/admin/orders/verify-pickup')
          .set('authorization', adminAuth)
          .send({
            orderNumber: ` ${order.orderNumber.toLowerCase()} `,
            pickupCode: ` ${confirmed.pickupCode.toLowerCase()} `,
          })
          .expect(HttpStatus.OK)
      ).body.data;

      expect(completed.status).toBe('completed');
    });

    it('prunes orphaned receipt and product files on the sweep tick', async () => {
      const { auth } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      await request(server())
        .post(`/orders/${order.id}/receipt`)
        .set('authorization', auth)
        .attach('file', tinyPng(), 'bukti.png')
        .expect(HttpStatus.CREATED);

      const plant = async (key: string) => {
        const target = join(resolve('.tmp/uploads-e2e'), key);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, tinyPng());
      };

      await plant('receipts/orphan.png');
      await plant('products/orphan.png');

      const pruned = await testApp.app.get(OrdersService).pruneOrphanedFiles();

      expect(pruned).toBeGreaterThanOrEqual(2);

      for (const key of ['receipts/orphan.png', 'products/orphan.png']) {
        const gone = await request(server()).get(
          `/uploads/${key}?t=${Date.now()}`,
        );
        expect(gone.status).toBe(HttpStatus.NOT_FOUND);
      }

      const reread = await request(server())
        .get(`/orders/${order.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      const live = await request(server()).get(
        new URL(reread.body.data.receiptUrl).pathname,
      );
      expect(live.status).toBe(HttpStatus.OK);
    });

    it('deletes the receipt file when the order is cancelled', async () => {
      const { auth } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      await request(server())
        .post(`/orders/${order.id}/receipt`)
        .set('authorization', auth)
        .attach('file', tinyPng(), 'bukti.png')
        .expect(HttpStatus.CREATED);

      await request(server())
        .post(`/orders/${order.id}/cancel`)
        .set('authorization', auth)
        .send({ reason: 'Jadi batal' })
        .expect(HttpStatus.OK);

      const cancelled = await request(server())
        .get(`/orders/${order.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(cancelled.body.data.receiptUrl).not.toBeNull();

      const [cleared] = await testApp.db
        .select({ key: orders.receiptStorageKey })
        .from(orders)
        .where(eq(orders.id, order.id))
        .limit(1);

      expect(cleared?.key).toBeNull();

      // Same rule through the admin path: a fresh product and buyer, receipt,
      // cancel as the store while still unpaid, and the bytes are gone there
      // too. A second prepare() would re-register buyer@example.com, so the
      // product is created directly and the buyer signed up fresh.
      const secondAdmin = await adminToken();
      const secondAdminAuth = `Bearer ${secondAdmin}`;
      const secondCreated = await createProduct(secondAdmin, {
        name: 'Second Hoodie',
        basePrice: 149000,
        variants: [{ size: 'L', color: 'Black', stock: 9 }],
      }).expect(HttpStatus.CREATED);

      const secondVariantId = secondCreated.body.data.variants[0].id as string;
      const secondBuyer = await signUp({ email: 'second@example.com' });
      const secondAuth = `Bearer ${secondBuyer.tokens.accessToken}`;

      await request(server())
        .post('/cart/items')
        .set('authorization', secondAuth)
        .send({ variantId: secondVariantId, quantity: 2 })
        .expect(HttpStatus.OK);

      const secondOrder = (
        await checkout(secondAuth).expect(HttpStatus.CREATED)
      ).body.data;

      await request(server())
        .post(`/orders/${secondOrder.id}/receipt`)
        .set('authorization', secondAuth)
        .attach('file', tinyPng(), 'bukti.png')
        .expect(HttpStatus.CREATED);

      await request(server())
        .post(`/admin/orders/${secondOrder.id}/cancel`)
        .set('authorization', secondAdminAuth)
        .send({ reason: 'Stok rusak' })
        .expect(HttpStatus.OK);

      const [row] = await testApp.db
        .select({ key: orders.receiptStorageKey })
        .from(orders)
        .where(eq(orders.id, secondOrder.id))
        .limit(1);

      expect(row?.key).toBeNull();
    });

    it('settles a buyer-cancel versus sweep race with one winner', async () => {
      const { auth } = await prepare();
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;
      const ordersService = testApp.app.get(OrdersService);
      const id = toOrderId(order.id);

      const [first, second] = await Promise.all([
        ordersService.cancelUnpaid(id, 'Dibatalkan oleh pembeli'),
        ordersService.cancelUnpaid(id, 'Pembayaran tidak diterima'),
      ]);

      expect([first, second].sort((a, b) => Number(a) - Number(b))).toEqual([
        false,
        true,
      ]);

      const reread = await request(server())
        .get(`/orders/${order.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(reread.body.data.status).toBe('cancelled');
      expect([
        'Dibatalkan oleh pembeli',
        'Pembayaran tidak diterima',
      ]).toContain(reread.body.data.cancelledReason);
    });

    it('refuses receipt upload and buyer cancel in the wrong state', async () => {
      const { admin, auth } = await prepare();
      const adminAuth = `Bearer ${admin}`;
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      await request(server())
        .post(`/orders/${order.id}/receipt`)
        .set('authorization', auth)
        .attach('file', tinyPng(), 'bukti.png')
        .expect(HttpStatus.CONFLICT);

      await request(server())
        .post(`/orders/${order.id}/cancel`)
        .set('authorization', auth)
        .send({})
        .expect(HttpStatus.CONFLICT);

      await request(server())
        .post('/admin/orders/verify-pickup')
        .set('authorization', adminAuth)
        .send({ orderNumber: order.orderNumber, pickupCode: 'WRONG1' })
        .expect(HttpStatus.NOT_FOUND);
    });

    it('pauses and reopens checkout through settings', async () => {
      const { admin, auth } = await prepare();
      const adminAuth = `Bearer ${admin}`;

      await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ checkoutEnabled: false })
        .expect(HttpStatus.OK);

      const paused = await request(server())
        .get('/admin/settings')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(paused.body.data.checkoutEnabled).toBe(false);

      const refused = await checkout(auth).expect(
        HttpStatus.SERVICE_UNAVAILABLE,
      );

      expect(refused.body.error.code).toBe('SERVICE_UNAVAILABLE');

      await request(server())
        .patch('/admin/settings')
        .set('authorization', adminAuth)
        .send({ checkoutEnabled: true })
        .expect(HttpStatus.OK);

      await checkout(auth).expect(HttpStatus.CREATED);
    });

    it('exports orders as CSV with filters', async () => {
      const { admin, auth } = await prepare();
      const adminAuth = `Bearer ${admin}`;
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      const all = await request(server())
        .get('/admin/orders/export')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(all.headers['content-type']).toContain('text/csv');
      expect(all.text).toContain(
        'order_number,status,buyer_email,buyer_name,payment_method,subtotal,shipping_fee,total,created_at',
      );
      expect(all.text).toContain(order.orderNumber);
      expect(all.text).toContain('buyer@example.com');

      const filtered = await request(server())
        .get('/admin/orders/export?status=paid')
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      expect(filtered.text).not.toContain(order.orderNumber);

      await request(server())
        .get('/admin/orders/export?month=20xx-13')
        .set('authorization', adminAuth)
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);

      const buyer = await signUp({ email: 'csv-buyer@example.com' });

      await request(server())
        .get('/admin/orders/export')
        .set('authorization', `Bearer ${buyer.tokens.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('applies a voucher and counts the single use', async () => {
      const { admin, auth, variantId } = await prepare({
        stock: 9,
        quantity: 2,
      });
      const adminAuth = `Bearer ${admin}`;

      const created = (
        await request(server())
          .post('/admin/vouchers')
          .set('authorization', adminAuth)
          .send({ code: 'hemat10', percentOff: 10, maxUses: 1 })
          .expect(HttpStatus.CREATED)
      ).body.data;

      expect(created.code).toBe('HEMAT10');

      const refill = () =>
        request(server())
          .post('/cart/items')
          .set('authorization', auth)
          .send({ variantId, quantity: 2 })
          .expect(HttpStatus.OK);

      const order = (
        await checkout(auth, { voucherCode: 'hemat10' }).expect(
          HttpStatus.CREATED,
        )
      ).body.data;

      expect(order.voucherCode).toBe('HEMAT10');
      expect(order.subtotal).toBe(298000);
      expect(order.discountAmount).toBe(29800);
      expect(order.total).toBe(298000 - 29800);

      await refill();
      await checkout(auth, { voucherCode: 'HEMAT10' }).expect(
        HttpStatus.CONFLICT,
      );
    });

    it('refuses unknown and inactive vouchers', async () => {
      const { admin, auth } = await prepare();
      const adminAuth = `Bearer ${admin}`;

      await checkout(auth, { voucherCode: 'NOPE' }).expect(
        HttpStatus.NOT_FOUND,
      );

      const voucher = (
        await request(server())
          .post('/admin/vouchers')
          .set('authorization', adminAuth)
          .send({ code: 'OFF', amountOff: 5000 })
          .expect(HttpStatus.CREATED)
      ).body.data;

      await request(server())
        .patch(`/admin/vouchers/${voucher.id}`)
        .set('authorization', adminAuth)
        .send({ isActive: false })
        .expect(HttpStatus.OK);

      await checkout(auth, { voucherCode: 'OFF' }).expect(HttpStatus.NOT_FOUND);
    });

    it('refuses a voucher deactivated after resolve but before consume', async () => {
      const { admin, auth, variantId } = await prepare({
        stock: 9,
        quantity: 2,
      });
      const adminAuth = `Bearer ${admin}`;

      const voucher = (
        await request(server())
          .post('/admin/vouchers')
          .set('authorization', adminAuth)
          .send({ code: 'FLIP', amountOff: 5000 })
          .expect(HttpStatus.CREATED)
      ).body.data;

      const refill = () =>
        request(server())
          .post('/cart/items')
          .set('authorization', auth)
          .send({ variantId, quantity: 2 })
          .expect(HttpStatus.OK);

      const ordersService = testApp.app.get(OrdersService);
      const vouchers = testApp.app.get(VouchersService);
      const spy = vi.spyOn(vouchers, 'consumeIn');

      spy.mockImplementationOnce(async (db, code) => {
        await request(server())
          .patch(`/admin/vouchers/${voucher.id}`)
          .set('authorization', adminAuth)
          .send({ isActive: false })
          .expect(HttpStatus.OK);

        return VouchersService.prototype.consumeIn.call(vouchers, db, code);
      });

      await checkout(auth, { voucherCode: 'FLIP' }).expect(HttpStatus.CONFLICT);

      spy.mockRestore();
      await refill();

      const listed = await request(server())
        .get('/orders')
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(listed.body.data).toHaveLength(0);
      void ordersService;
    });

    it('refuses order access without a token', async () => {
      await request(server()).get('/orders').expect(HttpStatus.UNAUTHORIZED);
      await request(server())
        .post('/orders')
        .send({ shippingMethod: 'pickup' })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('answers 404 for unknown order ids on every route', async () => {
      const { admin, auth } = await prepare();
      const adminAuth = `Bearer ${admin}`;
      const missing = '2a3f1c9e-0000-4000-8000-000000000000';

      await request(server())
        .get(`/orders/${missing}`)
        .set('authorization', auth)
        .expect(HttpStatus.NOT_FOUND);

      await request(server())
        .post(`/orders/${missing}/cancel`)
        .set('authorization', auth)
        .send({})
        .expect(HttpStatus.NOT_FOUND);

      await request(server())
        .post(`/orders/${missing}/receipt`)
        .set('authorization', auth)
        .attach('file', tinyPng(), 'bukti.png')
        .expect(HttpStatus.NOT_FOUND);

      await request(server())
        .get(`/admin/orders/${missing}`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.NOT_FOUND);

      await request(server())
        .post(`/admin/orders/${missing}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.NOT_FOUND);

      await request(server())
        .post(`/admin/orders/${missing}/cancel`)
        .set('authorization', adminAuth)
        .send({ reason: 'Tidak ada' })
        .expect(HttpStatus.NOT_FOUND);
    });

    it('refuses admin writes on a completed order', async () => {
      const { admin, auth } = await prepare();
      const adminAuth = `Bearer ${admin}`;
      const order = (await checkout(auth).expect(HttpStatus.CREATED)).body.data;

      await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      const completed = (
        await request(server())
          .post('/admin/orders/verify-pickup')
          .set('authorization', adminAuth)
          .send({
            orderNumber: order.orderNumber,
            pickupCode: (
              await request(server())
                .get(`/orders/${order.id}`)
                .set('authorization', auth)
                .expect(HttpStatus.OK)
            ).body.data.pickupCode,
          })
          .expect(HttpStatus.OK)
      ).body.data;

      expect(completed.status).toBe('completed');

      await request(server())
        .post(`/admin/orders/${order.id}/cancel`)
        .set('authorization', adminAuth)
        .send({ reason: 'Sudah selesai' })
        .expect(HttpStatus.CONFLICT);

      await request(server())
        .post(`/admin/orders/${order.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.CONFLICT);
    });

    it('supports unlimited pre-order checkout at stock 0, enforces PO window, and rejects mixed carts', async () => {
      const admin = await adminToken();
      const adminAuth = `Bearer ${admin}`;
      const buyer = await signUp({ email: 'po-buyer@example.com' });
      const auth = `Bearer ${buyer.tokens.accessToken}`;

      const futureEnd = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000,
      ).toISOString();
      const poCreated = await request(server())
        .post('/admin/products')
        .set('authorization', adminAuth)
        .send({
          name: 'Workshirt PO Batch 1',
          basePrice: 125000,
          status: 'published',
          saleType: 'preorder',
          preorderEndsAt: futureEnd,
          preorderNote: 'Estimasi produksi 14 hari kerja',
          variants: [{ size: 'L', color: 'Hitam', stock: 0 }],
        })
        .expect(HttpStatus.CREATED);

      const poProduct = poCreated.body.data;
      const poVariantId = poProduct.variants[0].id as string;
      expect(poProduct).toMatchObject({
        saleType: 'preorder',
        preorderOpen: true,
        inStock: true,
        preorderNote: 'Estimasi produksi 14 hari kerja',
      });
      expect(poProduct.variants[0].available).toBe(true);

      // Add qty 5 even though warehouse stock is 0.
      await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId: poVariantId, quantity: 5 })
        .expect(HttpStatus.OK);

      // Mixing a ready-stock item into the same cart is flagged and refused at checkout.
      const readyCreated = await request(server())
        .post('/admin/products')
        .set('authorization', adminAuth)
        .send({
          name: 'Stiker Ready',
          basePrice: 15000,
          status: 'published',
          variants: [{ size: 'One', color: 'Hijau', stock: 10 }],
        })
        .expect(HttpStatus.CREATED);
      const readyVariantId = readyCreated.body.data.variants[0].id as string;

      const mixedCart = await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId: readyVariantId, quantity: 1 })
        .expect(HttpStatus.OK);
      expect(mixedCart.body.data.hasMixedSaleTypes).toBe(true);

      await checkout(auth).expect(HttpStatus.CONFLICT);

      // Remove ready-stock item, then checkout & confirm payment without deducting stock.
      await request(server())
        .delete(`/cart/items/${readyVariantId}`)
        .set('authorization', auth)
        .expect(HttpStatus.NO_CONTENT);

      const poOrder = (await checkout(auth).expect(HttpStatus.CREATED)).body
        .data;
      expect(poOrder.items[0].saleType).toBe('preorder');

      const confirmed = (
        await request(server())
          .post(`/admin/orders/${poOrder.id}/confirm-payment`)
          .set('authorization', adminAuth)
          .expect(HttpStatus.OK)
      ).body.data;
      expect(confirmed.status).toBe('paid');
      expect(confirmed.pickupCode).toHaveLength(6);
      expect(await stockOf(poVariantId)).toBe(0);

      // Closing the pre-order window blocks new cart additions.
      const pastEnd = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      await request(server())
        .patch(`/admin/products/${poProduct.id}`)
        .set('authorization', adminAuth)
        .send({ preorderEndsAt: pastEnd })
        .expect(HttpStatus.OK);

      await request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId: poVariantId, quantity: 1 })
        .expect(HttpStatus.CONFLICT);
    });

    it('generates a reconciled 3-sheet Excel report filtered by period, status scope, and sale type', async () => {
      const admin = await adminToken();
      const adminAuth = `Bearer ${admin}`;
      const buyer = await signUp({
        email: 'report-buyer@example.com',
        name: 'Pembeli Laporan',
      });
      const buyerAuth = `Bearer ${buyer.tokens.accessToken}`;

      // Create a Ready Stock product with two price tiers (M = 100k, 3XL = 110k).
      const readyProduct = (
        await request(server())
          .post('/admin/products')
          .set('authorization', adminAuth)
          .send({
            name: 'Design Workshirt',
            basePrice: 100000,
            status: 'published',
            saleType: 'ready_stock',
            variants: [
              { size: 'M', color: 'Hitam', stock: 20 },
              { size: '3XL', color: 'Hitam', price: 110000, stock: 20 },
            ],
          })
          .expect(HttpStatus.CREATED)
      ).body.data;

      // Create a Pre-Order product at stock 0.
      const poProduct = (
        await request(server())
          .post('/admin/products')
          .set('authorization', adminAuth)
          .send({
            name: 'Jaket PO Angkatan',
            basePrice: 150000,
            status: 'published',
            saleType: 'preorder',
            variants: [{ size: 'L', color: 'Hijau', stock: 0 }],
          })
          .expect(HttpStatus.CREATED)
      ).body.data;

      // Order 1: Paid Ready Stock (2x M @100k + 1x 3XL @110k = 310k).
      await request(server())
        .post('/cart/items')
        .set('authorization', buyerAuth)
        .send({ variantId: readyProduct.variants[0].id, quantity: 2 })
        .expect(HttpStatus.OK);
      await request(server())
        .post('/cart/items')
        .set('authorization', buyerAuth)
        .send({ variantId: readyProduct.variants[1].id, quantity: 1 })
        .expect(HttpStatus.OK);
      const readyOrder = (await checkout(buyerAuth).expect(HttpStatus.CREATED))
        .body.data;
      await request(server())
        .post(`/admin/orders/${readyOrder.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      // Order 2: Paid Pre-Order (3x L @150k = 450k).
      await request(server())
        .post('/cart/items')
        .set('authorization', buyerAuth)
        .send({ variantId: poProduct.variants[0].id, quantity: 3 })
        .expect(HttpStatus.OK);
      const poOrder = (await checkout(buyerAuth).expect(HttpStatus.CREATED))
        .body.data;
      await request(server())
        .post(`/admin/orders/${poOrder.id}/confirm-payment`)
        .set('authorization', adminAuth)
        .expect(HttpStatus.OK);

      // Order 3: Unpaid pending_payment (must be excluded from default paid_all report).
      await request(server())
        .post('/cart/items')
        .set('authorization', buyerAuth)
        .send({ variantId: readyProduct.variants[0].id, quantity: 4 })
        .expect(HttpStatus.OK);
      await checkout(buyerAuth).expect(HttpStatus.CREATED);

      // Compute today's WIB date (YYYY-MM-DD).
      const wibToday = new Date(Date.now() + 7 * 3_600_000)
        .toISOString()
        .slice(0, 10);

      const binaryParser = (
        res: request.Response,
        cb: (err: Error | null, body: Buffer) => void,
      ) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
        res.on('error', (err: Error) => cb(err, Buffer.alloc(0)));
      };

      const reportRes = await request(server())
        .get(`/admin/orders/report?startDate=${wibToday}&endDate=${wibToday}`)
        .set('authorization', adminAuth)
        .buffer(true)
        .parse(binaryParser)
        .expect(HttpStatus.OK);

      expect(reportRes.headers['content-type']).toContain(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      expect(reportRes.headers['content-disposition']).toContain(
        `laporan-pemesanan-${wibToday}_sd_${wibToday}.xlsx`,
      );

      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(reportRes.body as unknown as ArrayBuffer);
      expect(wb.worksheets.map((ws) => ws.name)).toEqual([
        'Ringkasan Pemesanan',
        'Rekap Varian',
        'Detail Transaksi',
      ]);

      const summary = wb.getWorksheet('Ringkasan Pemesanan')!;
      // Row 3: Design Workshirt (Standar) 2 pcs @100k, Row 4: Design Workshirt (3XL) 1 pc @110k, Row 5: Jaket PO 3 pcs @150k
      // Row 6: Total Produk = 6 pcs, 760k (unpaid 4 pcs excluded!)
      expect(summary.getCell('C6').value).toBe(6);
      expect(summary.getCell('D6').value).toBe('');
      expect(summary.getCell('E6').value).toBe(760_000);
      // Row 8: Total Omzet = 760k (Ongkir row omitted when 0)
      expect(summary.getCell('E8').value).toBe(760_000);

      // Pre-Order only filter
      const poOnlyRes = await request(server())
        .get(
          `/admin/orders/report?startDate=${wibToday}&endDate=${wibToday}&saleType=preorder`,
        )
        .set('authorization', adminAuth)
        .buffer(true)
        .parse(binaryParser)
        .expect(HttpStatus.OK);

      const poWb = new ExcelJS.Workbook();
      await poWb.xlsx.load(poOnlyRes.body as unknown as ArrayBuffer);
      const poSummary = poWb.getWorksheet('Ringkasan Pemesanan')!;
      expect(poSummary.getCell('A3').value).toBe('Jaket PO Angkatan');
      expect(poSummary.getCell('B3').value).toBe('Pre-Order');
      expect(poSummary.getCell('C4').value).toBe(3);
      expect(poSummary.getCell('E4').value).toBe(450_000);

      // Invalid range (start > end) returns 400, non-admin returns 403.
      await request(server())
        .get('/admin/orders/report?startDate=2026-12-31&endDate=2026-12-01')
        .set('authorization', adminAuth)
        .expect(HttpStatus.BAD_REQUEST);

      await request(server())
        .get(`/admin/orders/report?startDate=${wibToday}&endDate=${wibToday}`)
        .set('authorization', buyerAuth)
        .expect(HttpStatus.FORBIDDEN);
    });
  });
});
