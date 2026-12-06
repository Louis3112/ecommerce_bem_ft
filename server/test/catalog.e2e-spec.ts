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

describe('Catalog (e2e)', () => {
  const { server, signUp, adminToken, createProduct, tinyPng, photoJpeg } =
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

  describe('catalog', () => {
    const publicList = () => request(server()).get('/products');

    it('starts empty and serves the catalogue without a token', async () => {
      const response = await publicList().expect(HttpStatus.OK);

      expect(response.body.data).toEqual([]);
      expect(response.body.meta).toMatchObject({
        page: 1,
        perPage: 20,
        total: 0,
        totalPages: 0,
      });
    });

    it('creates a product with variants and images in one request', async () => {
      const token = await adminToken();

      const response = await createProduct(token).expect(HttpStatus.CREATED);
      const product = response.body.data;

      expect(product).toMatchObject({
        slug: 'faculty-hoodie',
        name: 'Faculty Hoodie',
        status: 'published',
        basePrice: 149000,
        priceFrom: 149000,
        inStock: true,
        sizes: ['S', 'M'],
      });
      expect(product.variants).toHaveLength(2);
      // SKUs are generated, so an admin form never has to invent them.
      expect(product.variants[0].sku).toBe('FACULTY-HOODIE-S-BLACK');
      expect(product.variants[1]).toMatchObject({
        size: 'M',
        stock: 0,
        available: false,
      });
      expect(product.images).toEqual([
        expect.objectContaining({
          url: 'https://cdn.example.com/hoodie-front.webp',
          position: 0,
        }),
      ]);
    });

    it('gives a product with no variants one default variant, so stock has a home', async () => {
      const token = await adminToken();

      const response = await createProduct(token, {
        name: 'Sticker Pack',
        basePrice: 15000,
        variants: [],
        images: [],
      }).expect(HttpStatus.CREATED);

      expect(response.body.data.variants).toHaveLength(1);
      expect(response.body.data.variants[0]).toMatchObject({
        size: null,
        color: null,
        model: null,
        stock: 0,
        price: 15000,
      });
      expect(response.body.data.priceFrom).toBe(15000);
    });

    it('keeps a draft out of the public catalogue but visible to an admin', async () => {
      const token = await adminToken();
      const draft = await createProduct(token, {
        name: 'Secret Drop',
        status: 'draft',
      }).expect(HttpStatus.CREATED);

      await publicList()
        .expect(HttpStatus.OK)
        .expect(({ body }) => {
          expect(body.meta.total).toBe(0);
        });
      await request(server())
        .get('/products/secret-drop')
        .expect(HttpStatus.NOT_FOUND);

      const adminView = await request(server())
        .get('/admin/products')
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.OK);

      expect(adminView.body.meta.total).toBe(1);
      expect(adminView.body.data[0].id).toBe(draft.body.data.id);
    });

    it('filters by category, size, search and sorts by price', async () => {
      const token = await adminToken();
      await request(server())
        .post('/admin/categories')
        .set('authorization', `Bearer ${token}`)
        .send({ name: 'Apparel' })
        .expect(HttpStatus.CREATED);

      const [category] = (
        await request(server()).get('/categories').expect(HttpStatus.OK)
      ).body.data;

      await createProduct(token, { categoryId: category.id });
      await createProduct(token, {
        name: 'Enamel Pin',
        basePrice: 35000,
        categoryId: category.id,
        variants: [{ stock: 12 }],
      }).expect(HttpStatus.CREATED);

      const byCategory = await request(server())
        .get('/products?category=apparel')
        .expect(HttpStatus.OK);

      expect(byCategory.body.meta.total).toBe(2);
      // A size nobody stocks returns nothing rather than an error.
      const bySize = await request(server())
        .get('/products?size=XL')
        .expect(HttpStatus.OK);

      expect(bySize.body.meta.total).toBe(0);

      const bySearch = await request(server())
        .get('/products?search=pin')
        .expect(HttpStatus.OK);

      expect(
        bySearch.body.data.map((item: { name: string }) => item.name),
      ).toEqual(['Enamel Pin']);

      const byLiteral = await request(server())
        .get('/products?search=100%25')
        .expect(HttpStatus.OK);

      expect(byLiteral.body.meta.total).toBe(0);

      const byPrice = await request(server())
        .get('/products?sort=price_asc')
        .expect(HttpStatus.OK);

      expect(
        byPrice.body.data.map((item: { priceFrom: number }) => item.priceFrom),
      ).toEqual([35000, 149000]);

      const unknownCategory = await request(server())
        .get('/products?category=nope')
        .expect(HttpStatus.OK);

      expect(unknownCategory.body.meta.total).toBe(0);
      expect(
        (await request(server()).get('/categories').expect(HttpStatus.OK)).body
          .data[0],
      ).toMatchObject({ slug: 'apparel', productCount: 2 });
    });

    it('appends a counter instead of failing on a duplicate slug', async () => {
      const token = await adminToken();

      await createProduct(token).expect(HttpStatus.CREATED);
      const second = await createProduct(token, {
        variants: [{ size: 'L', stock: 1 }],
      }).expect(HttpStatus.CREATED);

      expect(second.body.data.slug).toBe('faculty-hoodie-2');
    });

    it('renames a category and re-slugs it', async () => {
      const token = await adminToken();
      await request(server())
        .post('/admin/categories')
        .set('authorization', `Bearer ${token}`)
        .send({ name: 'Apparel' })
        .expect(HttpStatus.CREATED);

      const [category] = (
        await request(server()).get('/categories').expect(HttpStatus.OK)
      ).body.data;

      await request(server())
        .patch(`/admin/categories/${category.id}`)
        .set('authorization', `Bearer ${token}`)
        .send({ name: 'Baju' })
        .expect(HttpStatus.NO_CONTENT);

      const [renamed] = (
        await request(server()).get('/categories').expect(HttpStatus.OK)
      ).body.data;

      expect(renamed).toMatchObject({ name: 'Baju', slug: 'baju' });
    });

    it('renaming a category to its own slug does not append a counter', async () => {
      const token = await adminToken();
      await request(server())
        .post('/admin/categories')
        .set('authorization', `Bearer ${token}`)
        .send({ name: 'Apparel' })
        .expect(HttpStatus.CREATED);

      const [category] = (
        await request(server()).get('/categories').expect(HttpStatus.OK)
      ).body.data;

      await request(server())
        .patch(`/admin/categories/${category.id}`)
        .set('authorization', `Bearer ${token}`)
        .send({ name: 'Apparel', sortOrder: 5 })
        .expect(HttpStatus.NO_CONTENT);

      const [same] = (
        await request(server()).get('/categories').expect(HttpStatus.OK)
      ).body.data;

      expect(same).toMatchObject({ slug: 'apparel', sortOrder: 5 });
    });

    it('refuses a second variant with the same size and colour', async () => {
      const token = await adminToken();
      const created = await createProduct(token).expect(HttpStatus.CREATED);

      const response = await request(server())
        .post(`/admin/products/${created.body.data.id}/variants`)
        .set('authorization', `Bearer ${token}`)
        .send({ size: 'S', color: 'Black', stock: 5 })
        .expect(HttpStatus.CONFLICT);

      expect(response.body.error.code).toBe('CONFLICT');
    });

    it('tells apart variants that differ only by model', async () => {
      const token = await adminToken();
      const created = await createProduct(token, {
        name: 'Faculty Workshirt',
        variants: [
          { size: 'M', color: 'Black', model: 'Regular', stock: 3 },
          { size: 'M', color: 'Black', model: 'Oversized', stock: 4 },
        ],
      }).expect(HttpStatus.CREATED);
      const [regular, oversized] = created.body.data.variants;

      expect(regular).toMatchObject({ model: 'Regular', stock: 3 });
      expect(oversized).toMatchObject({ model: 'Oversized', stock: 4 });
      expect(regular.sku).toBe('FACULTY-WORKSHIRT-M-BLACK-REGULAR');
      expect(oversized.sku).toBe('FACULTY-WORKSHIRT-M-BLACK-OVERSIZED');
      expect(oversized.sku).toContain('OVERSIZED');

      // Only the full size/colour/model triple is a duplicate.
      await request(server())
        .post(`/admin/products/${created.body.data.id}/variants`)
        .set('authorization', `Bearer ${token}`)
        .send({ size: 'M', color: 'Black', model: 'Oversized', stock: 1 })
        .expect(HttpStatus.CONFLICT);

      // Clearing a model onto an existing no-model twin collides as well,
      // which a plain UNIQUE over a nullable column would not catch.
      await request(server())
        .patch(`/admin/products/${created.body.data.id}/variants/${regular.id}`)
        .set('authorization', `Bearer ${token}`)
        .send({ model: null })
        .expect(HttpStatus.OK);

      await request(server())
        .patch(
          `/admin/products/${created.body.data.id}/variants/${oversized.id}`,
        )
        .set('authorization', `Bearer ${token}`)
        .send({ model: null })
        .expect(HttpStatus.CONFLICT);
    });

    it('sets and clears a variant model without touching its SKU', async () => {
      const token = await adminToken();
      const created = await createProduct(token, {
        name: 'Faculty Workshirt',
        variants: [{ size: 'M', color: 'Black', stock: 3 }],
      }).expect(HttpStatus.CREATED);
      const productId = created.body.data.id as string;
      const variantId = created.body.data.variants[0].id as string;

      const set = await request(server())
        .patch(`/admin/products/${productId}/variants/${variantId}`)
        .set('authorization', `Bearer ${token}`)
        .send({ model: 'Oversized' })
        .expect(HttpStatus.OK);

      expect(set.body.data.variants[0]).toMatchObject({
        model: 'Oversized',
        sku: 'FACULTY-WORKSHIRT-M-BLACK',
      });

      const cleared = await request(server())
        .patch(`/admin/products/${productId}/variants/${variantId}`)
        .set('authorization', `Bearer ${token}`)
        .send({ model: null })
        .expect(HttpStatus.OK);

      expect(cleared.body.data.variants[0]).toMatchObject({
        model: null,
        size: 'M',
        color: 'Black',
      });
    });

    it('trims a variant model and treats whitespace as no model', async () => {
      const token = await adminToken();
      const created = await createProduct(token, {
        name: 'Faculty Workshirt',
        variants: [
          { size: 'M', color: 'Black', model: '  Oversized  ', stock: 3 },
        ],
      }).expect(HttpStatus.CREATED);
      const productId = created.body.data.id as string;
      const variantId = created.body.data.variants[0].id as string;

      expect(created.body.data.variants[0]).toMatchObject({
        model: 'Oversized',
        sku: 'FACULTY-WORKSHIRT-M-BLACK-OVERSIZED',
      });

      const cleared = await request(server())
        .patch(`/admin/products/${productId}/variants/${variantId}`)
        .set('authorization', `Bearer ${token}`)
        .send({ model: '   ' })
        .expect(HttpStatus.OK);

      expect(cleared.body.data.variants[0].model).toBeNull();
    });

    it('sets stock absolutely and rejects a negative count', async () => {
      const token = await adminToken();
      const created = await createProduct(token).expect(HttpStatus.CREATED);
      const product = created.body.data;
      const soldOut = product.variants.find(
        (variant: { size: string }) => variant.size === 'M',
      );

      const restocked = await request(server())
        .patch(`/admin/products/${product.id}/variants/${soldOut.id}`)
        .set('authorization', `Bearer ${token}`)
        .send({ stock: 5 })
        .expect(HttpStatus.OK);

      expect(restocked.body.data).toMatchObject({ inStock: true });
      expect(restocked.body.data.variants[1]).toMatchObject({
        stock: 5,
        available: true,
      });

      const negative = await request(server())
        .patch(`/admin/products/${product.id}/variants/${soldOut.id}`)
        .set('authorization', `Bearer ${token}`)
        .send({ stock: -1 })
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);

      expect(negative.body.error.details).toEqual([
        expect.objectContaining({ field: 'stock' }),
      ]);
    });

    it('adds, reorders and detaches images', async () => {
      const token = await adminToken();
      const created = await createProduct(token).expect(HttpStatus.CREATED);
      const productId = created.body.data.id as string;
      const firstImageId = created.body.data.images[0].id as string;

      const second = await request(server())
        .post(`/admin/products/${productId}/images`)
        .set('authorization', `Bearer ${token}`)
        .send({
          url: 'https://cdn.example.com/hoodie-back.webp',
          alt: 'Back',
          position: 1,
        })
        .expect(HttpStatus.CREATED);

      expect(
        second.body.data.images.map((image: { alt: string }) => image.alt),
      ).toEqual(['Front', 'Back']);

      // Reorder by moving the first image after the second one.
      const reordered = await request(server())
        .patch(`/admin/products/${productId}/images/${firstImageId}`)
        .set('authorization', `Bearer ${token}`)
        .send({ position: 2 })
        .expect(HttpStatus.OK);

      expect(
        reordered.body.data.images.map((image: { alt: string }) => image.alt),
      ).toEqual(['Back', 'Front']);

      const imageId = second.body.data.images[1].id as string;

      await request(server())
        .delete(`/admin/products/${productId}/images/${imageId}`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.NO_CONTENT);
    });

    it('reorders product variants atomically even when all start at position 0', async () => {
      const token = await adminToken();
      const created = await createProduct(token, {
        variants: [
          { size: '2XL', color: 'Hitam', stock: 5, position: 0 },
          { size: 'M', color: 'Hitam', stock: 5, position: 0 },
          { size: 'S', color: 'Hitam', stock: 5, position: 0 },
        ],
      }).expect(HttpStatus.CREATED);

      const productId = created.body.data.id as string;
      const bySize = new Map<string, string>(
        created.body.data.variants.map((v: { id: string; size: string }) => [
          v.size,
          v.id,
        ]),
      );

      // Desired display order: S, M, 2XL.
      const reordered = await request(server())
        .patch(`/admin/products/${productId}/variants/reorder`)
        .set('authorization', `Bearer ${token}`)
        .send({
          variantIds: [bySize.get('S'), bySize.get('M'), bySize.get('2XL')],
        })
        .expect(HttpStatus.OK);

      expect(
        reordered.body.data.variants.map(
          (v: { size: string; position: number }) => ({
            size: v.size,
            position: v.position,
          }),
        ),
      ).toEqual([
        { size: 'S', position: 0 },
        { size: 'M', position: 1 },
        { size: '2XL', position: 2 },
      ]);
    });

    it('saves product, variants, and image order atomically without overwriting untouched stock', async () => {
      const token = await adminToken();
      const created = await createProduct(token, {
        name: 'Workshirt Bulk',
        basePrice: 120000,
        variants: [
          { size: 'L', color: 'Hitam', stock: 10, position: 0 },
          { size: 'S', color: 'Hitam', stock: 8, position: 1 },
        ],
        images: [
          { url: 'https://cdn.example.com/a.webp', alt: 'A', position: 0 },
          { url: 'https://cdn.example.com/b.webp', alt: 'B', position: 1 },
        ],
      }).expect(HttpStatus.CREATED);

      const productId = created.body.data.id as string;
      const variantL = created.body.data.variants.find(
        (v: { size: string }) => v.size === 'L',
      );
      const variantS = created.body.data.variants.find(
        (v: { size: string }) => v.size === 'S',
      );
      const [imgA, imgB] = created.body.data.images;

      // Simulate concurrent stock deduction on variantL (10 -> 7) before bulk save.
      await request(server())
        .patch(`/admin/products/${productId}/variants/${variantL.id}`)
        .set('authorization', `Bearer ${token}`)
        .send({ stock: 7 })
        .expect(HttpStatus.OK);

      // Bulk save: rename product, reorder S before L (without sending L's stock),
      // add M at position 1, and swap image order + alt text in one call.
      const saved = await request(server())
        .patch(`/admin/products/${productId}/bulk`)
        .set('authorization', `Bearer ${token}`)
        .send({
          product: { name: 'Workshirt Bulk v2' },
          createVariants: [
            { size: 'M', color: 'Hitam', stock: 5, position: 1 },
          ],
          updateVariants: [
            { id: variantS.id, position: 0 },
            { id: variantL.id, position: 2, price: 130000 },
          ],
          updateImages: [
            { id: imgB.id, alt: 'Utama', position: 0 },
            { id: imgA.id, alt: 'Belakang', position: 1 },
          ],
        })
        .expect(HttpStatus.OK);

      expect(saved.body.data.name).toBe('Workshirt Bulk v2');
      expect(
        saved.body.data.variants.map(
          (v: {
            size: string;
            price: number;
            stock: number;
            position: number;
          }) => ({
            size: v.size,
            price: v.price,
            stock: v.stock,
            position: v.position,
          }),
        ),
      ).toEqual([
        { size: 'S', price: 120000, stock: 8, position: 0 },
        { size: 'M', price: 120000, stock: 5, position: 1 },
        // Untouched stock stayed 7!
        { size: 'L', price: 130000, stock: 7, position: 2 },
      ]);
      expect(
        saved.body.data.images.map(
          (img: { alt: string; position: number }) => ({
            alt: img.alt,
            position: img.position,
          }),
        ),
      ).toEqual([
        { alt: 'Utama', position: 0 },
        { alt: 'Belakang', position: 1 },
      ]);

      // Rollback guarantee: conflicting create must roll back product rename too.
      await request(server())
        .patch(`/admin/products/${productId}/bulk`)
        .set('authorization', `Bearer ${token}`)
        .send({
          product: { name: 'Should Rollback' },
          createVariants: [
            { size: 'S', color: 'Hitam', stock: 1, position: 3 },
          ],
        })
        .expect(HttpStatus.CONFLICT);

      const afterConflict = await request(server())
        .get(`/admin/products/${productId}`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.OK);
      expect(afterConflict.body.data.name).toBe('Workshirt Bulk v2');
    });

    it('stores uploaded bytes and serves them back from the URL it returns', async () => {
      const token = await adminToken();
      const created = await createProduct(token, { images: [] }).expect(
        HttpStatus.CREATED,
      );
      const productId = created.body.data.id as string;

      const uploaded = await request(server())
        .post(`/admin/products/${productId}/images/upload`)
        .set('authorization', `Bearer ${token}`)
        .attach('file', tinyPng(), 'hoodie.png')
        .expect(HttpStatus.CREATED);

      const [image] = uploaded.body.data.images;
      expect(image.url).toMatch(
        /^http:\/\/localhost:3000\/uploads\/products\/[0-9a-f-]{36}\.png$/,
      );
      // The storage key is internal bookkeeping and is not part of the response.
      expect(image).not.toHaveProperty('storageKey');

      // Served back by the API, which is what a browser will do.
      const fetched = await request(server())
        .get(new URL(image.url).pathname)
        .expect(HttpStatus.OK);

      expect(fetched.headers['content-type']).toContain('image/png');
      expect(Buffer.from(fetched.body).equals(tinyPng())).toBe(true);
    });

    it('compresses a photo to a smaller WebP instead of storing it raw', async () => {
      const token = await adminToken();
      const created = await createProduct(token, { images: [] }).expect(
        HttpStatus.CREATED,
      );
      const productId = created.body.data.id as string;
      const photo = await photoJpeg();

      const uploaded = await request(server())
        .post(`/admin/products/${productId}/images/upload`)
        .set('authorization', `Bearer ${token}`)
        .attach('file', photo, 'photo.jpg')
        .expect(HttpStatus.CREATED);

      const [image] = uploaded.body.data.images;
      expect(image.url).toMatch(
        /^http:\/\/localhost:3000\/uploads\/products\/[0-9a-f-]{36}\.webp$/,
      );

      const fetched = await request(server())
        .get(new URL(image.url).pathname)
        .expect(HttpStatus.OK);

      expect(fetched.headers['content-type']).toContain('image/webp');

      const served = Buffer.from(fetched.body);
      expect(served.length).toBeLessThan(photo.length);
      expect(served.slice(8, 12).toString()).toBe('WEBP');
    });

    it('keeps an already small image unchanged instead of re-encoding it worse', async () => {
      const token = await adminToken();
      const created = await createProduct(token, { images: [] }).expect(
        HttpStatus.CREATED,
      );
      const productId = created.body.data.id as string;

      const uploaded = await request(server())
        .post(`/admin/products/${productId}/images/upload`)
        .set('authorization', `Bearer ${token}`)
        .attach('file', tinyPng(), 'hoodie.png')
        .expect(HttpStatus.CREATED);

      const [image] = uploaded.body.data.images;
      expect(image.url).toMatch(/\.png$/);

      const fetched = await request(server())
        .get(new URL(image.url).pathname)
        .expect(HttpStatus.OK);

      expect(Buffer.from(fetched.body).equals(tinyPng())).toBe(true);
    });

    it('refuses bytes that claim an allowed type but decode as nothing', async () => {
      const token = await adminToken();
      const created = await createProduct(token, { images: [] }).expect(
        HttpStatus.CREATED,
      );

      const response = await request(server())
        .post(`/admin/products/${created.body.data.id}/images/upload`)
        .set('authorization', `Bearer ${token}`)
        .attach('file', Buffer.from('this is not image data'), 'fake.jpg')
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);

      expect(response.body.error).toMatchObject({
        code: 'VALIDATION_ERROR',
        message: expect.stringContaining('not a readable image'),
      });
    });

    it('refuses a file that is not an allowed image type', async () => {
      const token = await adminToken();
      const created = await createProduct(token, { images: [] }).expect(
        HttpStatus.CREATED,
      );

      const response = await request(server())
        .post(`/admin/products/${created.body.data.id}/images/upload`)
        .set('authorization', `Bearer ${token}`)
        .attach('file', Buffer.from('not an image'), 'notes.txt')
        .expect(HttpStatus.UNSUPPORTED_MEDIA_TYPE);

      expect(response.body.error).toMatchObject({
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: expect.stringContaining('Allowed image types'),
      });
    });

    it('refuses an oversized upload with 413', async () => {
      const token = await adminToken();
      const created = await createProduct(token, { images: [] }).expect(
        HttpStatus.CREATED,
      );

      const response = await request(server())
        .post(`/admin/products/${created.body.data.id}/images/upload`)
        .set('authorization', `Bearer ${token}`)
        .attach('file', Buffer.alloc(6 * 1024 * 1024, 1), 'huge.png')
        .expect(HttpStatus.PAYLOAD_TOO_LARGE);

      expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    });

    it('refuses an upload with no file, and a customer at all', async () => {
      const token = await adminToken();
      const created = await createProduct(token, { images: [] }).expect(
        HttpStatus.CREATED,
      );
      const customer = await signUp({ email: 'uploader@example.com' });

      await request(server())
        .post(`/admin/products/${created.body.data.id}/images/upload`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.BAD_REQUEST);

      await request(server())
        .post(`/admin/products/${created.body.data.id}/images/upload`)
        .set('authorization', `Bearer ${customer.tokens.accessToken}`)
        .attach('file', tinyPng(), 'hoodie.png')
        .expect(HttpStatus.FORBIDDEN);
    });

    it('removes the stored object when an uploaded image is deleted', async () => {
      const token = await adminToken();
      const created = await createProduct(token, { images: [] }).expect(
        HttpStatus.CREATED,
      );
      const productId = created.body.data.id as string;

      const uploaded = await request(server())
        .post(`/admin/products/${productId}/images/upload`)
        .set('authorization', `Bearer ${token}`)
        .attach('file', tinyPng(), 'hoodie.png')
        .expect(HttpStatus.CREATED);

      const [image] = uploaded.body.data.images;
      const path = new URL(image.url).pathname;

      await request(server()).get(path).expect(HttpStatus.OK);

      await request(server())
        .delete(`/admin/products/${productId}/images/${image.id}`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.NO_CONTENT);

      // The row is gone and so is the file, so nothing is left to serve.
      await request(server()).get(path).expect(HttpStatus.NOT_FOUND);

      const detail = await request(server())
        .get(`/admin/products/${productId}`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.OK);

      expect(detail.body.data.images).toEqual([]);
    });

    it('archives a product instead of deleting it', async () => {
      const token = await adminToken();
      const created = await createProduct(token).expect(HttpStatus.CREATED);
      const productId = created.body.data.id as string;

      await request(server())
        .delete(`/admin/products/${productId}`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.NO_CONTENT);

      const stillThere = await request(server())
        .get(`/admin/products/${productId}`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.OK);

      expect(stillThere.body.data.status).toBe('archived');
      expect((await publicList().expect(HttpStatus.OK)).body.meta.total).toBe(
        0,
      );
      await request(server())
        .get('/products/faculty-hoodie')
        .expect(HttpStatus.NOT_FOUND);
    });

    it('moves a product to a new slug and prices it again', async () => {
      const token = await adminToken();
      const created = await createProduct(token).expect(HttpStatus.CREATED);
      const productId = created.body.data.id as string;

      const updated = await request(server())
        .patch(`/admin/products/${productId}`)
        .set('authorization', `Bearer ${token}`)
        .send({ slug: 'hoodie-2026', basePrice: 159000 })
        .expect(HttpStatus.OK);

      expect(updated.body.data).toMatchObject({
        slug: 'hoodie-2026',
        basePrice: 159000,
      });

      const publicDetail = await request(server())
        .get('/products/hoodie-2026')
        .expect(HttpStatus.OK);

      // The variant kept no price of its own, so it follows the new base price.
      expect(publicDetail.body.data.variants[0].price).toBe(159000);
      await request(server())
        .get('/products/faculty-hoodie')
        .expect(HttpStatus.NOT_FOUND);
    });

    it('refuses catalog writes for a customer and reports unknown ids', async () => {
      const customer = await signUp({ email: 'shopper@example.com' });

      await request(server())
        .post('/admin/products')
        .set('authorization', `Bearer ${customer.tokens.accessToken}`)
        .send({ name: 'Nope', basePrice: 1000 })
        .expect(HttpStatus.FORBIDDEN);

      const token = await adminToken();
      await request(server())
        .patch('/admin/products/2a3f1c9e-0000-4000-8000-000000000000')
        .set('authorization', `Bearer ${token}`)
        .send({ basePrice: 1000 })
        .expect(HttpStatus.NOT_FOUND);
    });

    it('reorders products atomically and controls public position sort order', async () => {
      const token = await adminToken();
      const first = (
        await createProduct(token, {
          name: 'Workshirt Alpha',
          position: 0,
        }).expect(HttpStatus.CREATED)
      ).body.data as { id: string; name: string };
      const second = (
        await createProduct(token, {
          name: 'Hoodie Beta',
          position: 0,
        }).expect(HttpStatus.CREATED)
      ).body.data as { id: string; name: string };
      const third = (
        await createProduct(token, {
          name: 'Lanyard Gamma',
          position: 0,
        }).expect(HttpStatus.CREATED)
      ).body.data as { id: string; name: string };

      // Desired display priority: third, first, second.
      await request(server())
        .patch('/admin/products/reorder')
        .set('authorization', `Bearer ${token}`)
        .send({ productIds: [third.id, first.id, second.id] })
        .expect(HttpStatus.NO_CONTENT);

      const publicList = await request(server())
        .get('/products?sort=position')
        .expect(HttpStatus.OK);

      expect(
        publicList.body.data.map((item: { id: string; position: number }) => ({
          id: item.id,
          position: item.position,
        })),
      ).toEqual([
        { id: third.id, position: 0 },
        { id: first.id, position: 1 },
        { id: second.id, position: 2 },
      ]);

      // Rejects duplicate or unknown product ids.
      await request(server())
        .patch('/admin/products/reorder')
        .set('authorization', `Bearer ${token}`)
        .send({ productIds: [first.id, first.id] })
        .expect(HttpStatus.BAD_REQUEST);

      await request(server())
        .patch('/admin/products/reorder')
        .set('authorization', `Bearer ${token}`)
        .send({
          productIds: [first.id, '2a3f1c9e-0000-4000-8000-000000000000'],
        })
        .expect(HttpStatus.BAD_REQUEST);
    });
  });
});
