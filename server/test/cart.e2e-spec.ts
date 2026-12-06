import { HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApi } from './support/api.js';
import {
  clearDatabase,
  closeTestApp,
  createTestApp,
  testApp,
} from './support/app.js';

describe('Cart (e2e)', () => {
  const { server, signUp, adminToken, createProduct } = createApi(testApp);

  beforeAll(async () => {
    await createTestApp();
  });

  beforeEach(async () => {
    await clearDatabase(testApp.db);
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe('cart', () => {
    /** Creates a published product and returns its variants, plus a signed in shopper. */
    const shopper = async (email = 'shopper@example.com') => {
      const token = await adminToken();
      const created = await createProduct(token, {
        name: 'Tumbler',
        basePrice: 125000,
        variants: [
          { color: 'Matte Black', stock: 5 },
          { color: 'Limited Gold', stock: 3, price: 165000 },
          { color: 'Sold Out', stock: 0 },
        ],
      }).expect(HttpStatus.CREATED);

      const session = await signUp({ email });

      return {
        auth: `Bearer ${session.tokens.accessToken}`,
        variants: created.body.data.variants as {
          id: string;
          sku: string;
          color: string;
          price: number;
          stock: number;
        }[],
      };
    };

    const getCart = (auth: string) =>
      request(server()).get('/cart').set('authorization', auth);

    const addItem = (auth: string, variantId: string, quantity?: number) =>
      request(server())
        .post('/cart/items')
        .set('authorization', auth)
        .send({ variantId, ...(quantity === undefined ? {} : { quantity }) });

    it('starts empty for a new account', async () => {
      const session = await signUp();

      const response = await getCart(
        `Bearer ${session.tokens.accessToken}`,
      ).expect(HttpStatus.OK);

      expect(response.body.data).toEqual({
        items: [],
        subtotal: 0,
        itemCount: 0,
        hasUnavailableItems: false,
        hasMixedSaleTypes: false,
      });
    });

    it('refuses an unauthenticated caller', async () => {
      await request(server()).get('/cart').expect(HttpStatus.UNAUTHORIZED);
    });

    it('holds one line when two adds race past the stock', async () => {
      const { auth, variants } = await shopper();
      const limited = variants.find((v) => v.color === 'Limited Gold')!;

      const [first, second] = await Promise.all([
        addItem(auth, limited.id, 2),
        addItem(auth, limited.id, 2),
      ]);

      expect([first.status, second.status].sort((a, b) => a - b)).toEqual([
        200, 409,
      ]);

      const cart = await getCart(auth).expect(HttpStatus.OK);
      const line = cart.body.data.items.find(
        (item: { variantId: string }) => item.variantId === limited.id,
      );

      expect(line.quantity).toBeLessThanOrEqual(3);
    });

    it('adds a variant with its resolved price, image and stock', async () => {
      const { auth, variants } = await shopper();
      const gold = variants.find((variant) => variant.color === 'Limited Gold');

      const response = await addItem(auth, gold!.id).expect(HttpStatus.OK);
      const [item] = response.body.data.items;

      // 165000 comes from the variant override, not the 125000 base price.
      expect(item).toMatchObject({
        variantId: gold!.id,
        productName: 'Tumbler',
        productSlug: 'tumbler',
        color: 'Limited Gold',
        quantity: 1,
        unitPrice: 165000,
        lineTotal: 165000,
        stock: 3,
        available: true,
      });
      expect(response.body.data).toMatchObject({
        subtotal: 165000,
        itemCount: 1,
      });
    });

    it('exposes the variant model on the cart line', async () => {
      const token = await adminToken();
      const created = await createProduct(token, {
        name: 'Faculty Workshirt',
        variants: [
          { size: 'M', color: 'Black', model: 'Regular', stock: 3 },
          { size: 'M', color: 'Black', model: 'Oversized', stock: 3 },
        ],
      }).expect(HttpStatus.CREATED);
      const [regular, oversized] = created.body.data.variants;
      const session = await signUp({ email: 'model-shopper@example.com' });
      const auth = `Bearer ${session.tokens.accessToken}`;

      await addItem(auth, regular.id).expect(HttpStatus.OK);
      const response = await addItem(auth, oversized.id).expect(HttpStatus.OK);
      const models = new Map(
        response.body.data.items.map(
          (item: { variantId: string; model: string }) => [
            item.variantId,
            item.model,
          ],
        ),
      );

      expect(models.get(regular.id)).toBe('Regular');
      expect(models.get(oversized.id)).toBe('Oversized');

      // The same data comes back on a fresh read, not just the write response.
      const cart = await getCart(auth).expect(HttpStatus.OK);
      const line = cart.body.data.items.find(
        (item: { variantId: string }) => item.variantId === oversized.id,
      );

      expect(line).toMatchObject({
        size: 'M',
        color: 'Black',
        model: 'Oversized',
      });
    });

    it('increments when the same variant is added again', async () => {
      const { auth, variants } = await shopper();
      const black = variants.find((variant) => variant.color === 'Matte Black');

      await addItem(auth, black!.id, 2).expect(HttpStatus.OK);
      const response = await addItem(auth, black!.id).expect(HttpStatus.OK);

      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data).toMatchObject({
        itemCount: 3,
        subtotal: 375000,
      });
    });

    it('refuses more than the stock left', async () => {
      const { auth, variants } = await shopper();
      const gold = variants.find((variant) => variant.color === 'Limited Gold');

      const response = await addItem(auth, gold!.id, 4).expect(
        HttpStatus.CONFLICT,
      );

      expect(response.body.error).toMatchObject({
        code: 'CONFLICT',
        message: 'Only 3 left of Tumbler',
      });
    });

    it('refuses a sold out variant and an unknown variant', async () => {
      const { auth, variants } = await shopper();
      const soldOut = variants.find((variant) => variant.color === 'Sold Out');

      const outOfStock = await addItem(auth, soldOut!.id).expect(
        HttpStatus.CONFLICT,
      );

      expect(outOfStock.body.error.message).toBe('Tumbler is out of stock');

      await addItem(auth, '2a3f1c9e-0000-4000-8000-000000000000').expect(
        HttpStatus.NOT_FOUND,
      );
    });

    it('refuses a variant of a product that is not published', async () => {
      const token = await adminToken();
      const draft = await createProduct(token, {
        name: 'Secret Drop',
        status: 'draft',
        variants: [{ stock: 10 }],
      }).expect(HttpStatus.CREATED);
      const session = await signUp();

      const response = await addItem(
        `Bearer ${session.tokens.accessToken}`,
        draft.body.data.variants[0].id,
      ).expect(HttpStatus.CONFLICT);

      expect(response.body.error.message).toBe('This product is not available');
    });

    it('sets a quantity absolutely and re-checks stock', async () => {
      const { auth, variants } = await shopper();
      const gold = variants.find((variant) => variant.color === 'Limited Gold');

      await addItem(auth, gold!.id).expect(HttpStatus.OK);

      const updated = await request(server())
        .patch(`/cart/items/${gold!.id}`)
        .set('authorization', auth)
        .send({ quantity: 3 })
        .expect(HttpStatus.OK);

      expect(updated.body.data).toMatchObject({
        itemCount: 3,
        subtotal: 495000,
      });

      await request(server())
        .patch(`/cart/items/${gold!.id}`)
        .set('authorization', auth)
        .send({ quantity: 4 })
        .expect(HttpStatus.CONFLICT);

      await request(server())
        .patch(`/cart/items/${gold!.id}`)
        .set('authorization', auth)
        .send({ quantity: 0 })
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);
    });

    it('marks a line unavailable once stock drops below the quantity', async () => {
      const { auth, variants } = await shopper();
      const black = variants.find((variant) => variant.color === 'Matte Black');
      const token = await adminToken();
      const product = await request(server())
        .get('/admin/products')
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.OK);

      await addItem(auth, black!.id, 3).expect(HttpStatus.OK);

      await request(server())
        .patch(
          `/admin/products/${product.body.data[0].id}/variants/${black!.id}`,
        )
        .set('authorization', `Bearer ${token}`)
        .send({ stock: 1 })
        .expect(HttpStatus.OK);

      const response = await getCart(auth).expect(HttpStatus.OK);

      expect(response.body.data.items[0]).toMatchObject({
        quantity: 3,
        stock: 1,
        available: false,
      });
      expect(response.body.data.hasUnavailableItems).toBe(true);
    });

    it('removes one line idempotently and empties the cart', async () => {
      const { auth, variants } = await shopper();
      const black = variants.find((variant) => variant.color === 'Matte Black');
      const gold = variants.find((variant) => variant.color === 'Limited Gold');

      await addItem(auth, black!.id, 2).expect(HttpStatus.OK);
      await addItem(auth, gold!.id).expect(HttpStatus.OK);

      await request(server())
        .delete(`/cart/items/${black!.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.NO_CONTENT);

      // Removing it again is still a success, so a double click cannot error.
      await request(server())
        .delete(`/cart/items/${black!.id}`)
        .set('authorization', auth)
        .expect(HttpStatus.NO_CONTENT);

      const remaining = await getCart(auth).expect(HttpStatus.OK);

      expect(remaining.body.data.items).toHaveLength(1);
      expect(remaining.body.data.itemCount).toBe(1);

      await request(server())
        .delete('/cart')
        .set('authorization', auth)
        .expect(HttpStatus.NO_CONTENT);

      const emptied = await getCart(auth).expect(HttpStatus.OK);

      expect(emptied.body.data).toEqual({
        items: [],
        subtotal: 0,
        itemCount: 0,
        hasUnavailableItems: false,
        hasMixedSaleTypes: false,
      });
    });

    it('keeps carts apart: one shopper cannot touch another cart', async () => {
      const first = await shopper('one@example.com');
      const second = await shopper('two@example.com');
      const black = first.variants.find(
        (variant) => variant.color === 'Matte Black',
      );

      await addItem(first.auth, black!.id, 2).expect(HttpStatus.OK);

      // The variant is not in the second cart, so it reads as missing rather
      // than forbidden, which reveals nothing about the first cart.
      await request(server())
        .patch(`/cart/items/${black!.id}`)
        .set('authorization', second.auth)
        .send({ quantity: 1 })
        .expect(HttpStatus.NOT_FOUND);

      const unchanged = await getCart(first.auth).expect(HttpStatus.OK);

      expect(unchanged.body.data.itemCount).toBe(2);
      expect(
        (await getCart(second.auth).expect(HttpStatus.OK)).body.data.itemCount,
      ).toBe(0);
    });
  });
});
