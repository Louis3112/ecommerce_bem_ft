import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { isUniqueViolation } from '@/platform/database/postgres.errors.js';
import { categories } from '@/platform/database/schema/categories.js';
import { productImages } from '@/platform/database/schema/product-images.js';
import { productVariants } from '@/platform/database/schema/product-variants.js';
import { products } from '@/platform/database/schema/products.js';
import type { FileStorage } from '@/platform/storage/file-storage.interface.js';
import { FILE_STORAGE } from '@/platform/storage/file-storage.interface.js';
import { productImageKey } from '@/platform/storage/image-upload.js';
import type { OptimizedImage } from '@/platform/storage/optimize-image.js';
import { optimizeImage } from '@/platform/storage/optimize-image.js';
import { ApiException } from '@/shared/http/exception.js';
import { ensureUniqueSlug, slugify } from '@/shared/text/slug.js';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, max, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { CatalogService } from '../catalog.service.js';
import type {
  CreateCategoryDto,
  UpdateCategoryDto,
} from '../dto/category.dto.js';
import type {
  BulkSaveProductDto,
  CreateImageDto,
  CreateProductDto,
  CreateVariantDto,
  UpdateImageDto,
  UpdateProductDto,
  UpdateVariantDto,
} from '../dto/product.dto.js';
import { ProductDetailDto } from '../dto/product.dto.js';

const SKU_SUFFIX_ATTEMPTS = 100;

interface UploadedImage {
  mimetype: string;
  buffer: Buffer;
}

@Injectable()
export class CatalogAdminService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly catalog: CatalogService,
    @Inject(FILE_STORAGE) private readonly storage: FileStorage,
  ) {}

  async createCategory(input: CreateCategoryDto): Promise<{ id: string }> {
    const slug = await this.uniqueCategorySlug(input.name);

    const [created] = await this.db
      .insert(categories)
      .values({ name: input.name, slug, sortOrder: input.sortOrder ?? 0 })
      .returning({ id: categories.id });

    if (!created) {
      throw new Error('insert into categories returned no row');
    }

    return created;
  }

  async updateCategory(id: string, input: UpdateCategoryDto): Promise<void> {
    const updated = await this.db
      .update(categories)
      .set({
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.name === undefined
          ? {}
          : { slug: await this.uniqueCategorySlug(input.name, id) }),
        ...(input.sortOrder === undefined
          ? {}
          : { sortOrder: input.sortOrder }),
        updatedAt: new Date(),
      })
      .where(eq(categories.id, id))
      .returning({ id: categories.id });

    if (updated.length === 0) {
      throw ApiException.notFound(`No category with the id ${id}`);
    }
  }

  async deleteCategory(id: string): Promise<void> {
    const deleted = await this.db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });

    if (deleted.length === 0) {
      throw ApiException.notFound(`No category with the id ${id}`);
    }
  }

  async createProduct(input: CreateProductDto): Promise<ProductDetailDto> {
    if (input.categoryId !== undefined) {
      await this.assertCategoryExists(input.categoryId);
    }

    const preorderStartsAt = parseOptionalDate(input.preorderStartsAt);
    const preorderEndsAt = parseOptionalDate(input.preorderEndsAt);
    assertValidPreorderWindow(preorderStartsAt, preorderEndsAt);

    const slug = await this.uniqueProductSlug(input.slug ?? input.name);

    try {
      const id = await this.db.transaction(async (tx) => {
        const position = input.position ?? (await this.nextProductPosition(tx));

        const [created] = await tx
          .insert(products)
          .values({
            slug,
            name: input.name,
            description: input.description ?? null,
            basePrice: input.basePrice,
            position,
            categoryId: input.categoryId ?? null,
            status: input.status ?? 'draft',
            saleType: input.saleType ?? 'ready_stock',
            preorderStartsAt,
            preorderEndsAt,
            preorderNote: input.preorderNote?.trim() || null,
          })
          .returning({ id: products.id });

        if (!created) {
          throw new Error('insert into products returned no row');
        }

        const variants = input.variants?.length ? input.variants : [{}];

        for (const [index, variant] of variants.entries()) {
          // Whitespace means "no model", the same as an empty string or null.
          const model = variant.model?.trim() || null;

          await tx.insert(productVariants).values({
            productId: created.id,
            sku: await this.resolveSku(variant, slug),
            size: variant.size ?? null,
            color: variant.color ?? null,
            model,
            price: variant.price ?? null,
            stock: variant.stock ?? 0,
            position: variant.position ?? index,
          });
        }

        for (const [index, image] of (input.images ?? []).entries()) {
          await tx.insert(productImages).values({
            productId: created.id,
            url: image.url,
            alt: image.alt ?? null,
            position: image.position ?? index,
          });
        }

        return created.id;
      });

      return await this.catalog.getProductById(id);
    } catch (error) {
      throw asConflictOrRethrow(
        error,
        'A product with this slug or SKU already exists',
      );
    }
  }

  async updateProduct(
    id: string,
    input: UpdateProductDto,
  ): Promise<ProductDetailDto> {
    const existing = await this.findProductOrFail(id);

    if (input.categoryId !== undefined && input.categoryId !== null) {
      await this.assertCategoryExists(input.categoryId);
    }

    const nextStartsAt =
      input.preorderStartsAt === undefined
        ? existing.preorderStartsAt
        : parseOptionalDate(input.preorderStartsAt);
    const nextEndsAt =
      input.preorderEndsAt === undefined
        ? existing.preorderEndsAt
        : parseOptionalDate(input.preorderEndsAt);
    assertValidPreorderWindow(nextStartsAt, nextEndsAt);

    const slug =
      input.slug === undefined
        ? undefined
        : await this.uniqueProductSlug(input.slug, id);

    try {
      await this.db
        .update(products)
        .set({
          ...(input.name === undefined ? {} : { name: input.name }),
          ...(slug === undefined ? {} : { slug }),
          ...(input.description === undefined
            ? {}
            : { description: input.description }),
          ...(input.basePrice === undefined
            ? {}
            : { basePrice: input.basePrice }),
          ...(input.position === undefined ? {} : { position: input.position }),
          ...(input.categoryId === undefined
            ? {}
            : { categoryId: input.categoryId }),
          ...(input.status === undefined ? {} : { status: input.status }),
          ...(input.saleType === undefined ? {} : { saleType: input.saleType }),
          ...(input.preorderStartsAt === undefined
            ? {}
            : { preorderStartsAt: nextStartsAt }),
          ...(input.preorderEndsAt === undefined
            ? {}
            : { preorderEndsAt: nextEndsAt }),
          ...(input.preorderNote === undefined
            ? {}
            : { preorderNote: input.preorderNote?.trim() || null }),
          updatedAt: new Date(),
        })
        .where(eq(products.id, id));
    } catch (error) {
      throw asConflictOrRethrow(
        error,
        'Another product already uses this slug',
      );
    }

    return await this.catalog.getProductById(id);
  }

  /**
   * Commits product metadata, variant changes, and image metadata/order in one
   * database transaction. Only fields sent on each variant update are written,
   * so untouched stock cannot be overwritten by a stale form snapshot.
   */
  async saveProductBulk(
    id: string,
    input: BulkSaveProductDto,
  ): Promise<ProductDetailDto> {
    const existing = await this.findProductOrFail(id);

    if (
      input.product?.categoryId !== undefined &&
      input.product.categoryId !== null
    ) {
      await this.assertCategoryExists(input.product.categoryId);
    }

    const nextSlug =
      input.product?.slug === undefined
        ? existing.slug
        : await this.uniqueProductSlug(input.product.slug, id);

    const nextStartsAt =
      input.product?.preorderStartsAt === undefined
        ? existing.preorderStartsAt
        : parseOptionalDate(input.product.preorderStartsAt);
    const nextEndsAt =
      input.product?.preorderEndsAt === undefined
        ? existing.preorderEndsAt
        : parseOptionalDate(input.product.preorderEndsAt);
    assertValidPreorderWindow(nextStartsAt, nextEndsAt);

    const removedImageKeys: string[] = [];

    try {
      await this.db.transaction(async (tx) => {
        const now = new Date();

        if (input.product !== undefined) {
          const patch = input.product;
          await tx
            .update(products)
            .set({
              ...(patch.name === undefined ? {} : { name: patch.name }),
              ...(patch.slug === undefined ? {} : { slug: nextSlug }),
              ...(patch.description === undefined
                ? {}
                : { description: patch.description }),
              ...(patch.basePrice === undefined
                ? {}
                : { basePrice: patch.basePrice }),
              ...(patch.position === undefined
                ? {}
                : { position: patch.position }),
              ...(patch.categoryId === undefined
                ? {}
                : { categoryId: patch.categoryId }),
              ...(patch.status === undefined ? {} : { status: patch.status }),
              ...(patch.saleType === undefined
                ? {}
                : { saleType: patch.saleType }),
              ...(patch.preorderStartsAt === undefined
                ? {}
                : { preorderStartsAt: nextStartsAt }),
              ...(patch.preorderEndsAt === undefined
                ? {}
                : { preorderEndsAt: nextEndsAt }),
              ...(patch.preorderNote === undefined
                ? {}
                : { preorderNote: patch.preorderNote?.trim() || null }),
              updatedAt: now,
            })
            .where(eq(products.id, id));
        }

        // Delete removed variants first so recreating the same (size, color, model)
        // or SKU in the same save succeeds cleanly.
        for (const variantId of input.deleteVariantIds ?? []) {
          const deleted = await tx
            .delete(productVariants)
            .where(
              and(
                eq(productVariants.id, variantId),
                eq(productVariants.productId, id),
              ),
            )
            .returning({ id: productVariants.id });

          if (deleted.length === 0) {
            throw ApiException.notFound(
              `No variant ${variantId} on product ${id}`,
            );
          }
        }

        for (const variant of input.updateVariants ?? []) {
          const updated = await tx
            .update(productVariants)
            .set({
              ...(variant.size === undefined ? {} : { size: variant.size }),
              ...(variant.color === undefined ? {} : { color: variant.color }),
              ...(variant.model === undefined
                ? {}
                : { model: variant.model?.trim() || null }),
              ...(variant.price === undefined ? {} : { price: variant.price }),
              ...(variant.stock === undefined ? {} : { stock: variant.stock }),
              ...(variant.position === undefined
                ? {}
                : { position: variant.position }),
              updatedAt: now,
            })
            .where(
              and(
                eq(productVariants.id, variant.id),
                eq(productVariants.productId, id),
              ),
            )
            .returning({ id: productVariants.id });

          if (updated.length === 0) {
            throw ApiException.notFound(
              `No variant ${variant.id} on product ${id}`,
            );
          }
        }

        let fallbackPos = await this.nextVariantPosition(id);
        for (const variant of input.createVariants ?? []) {
          const model = variant.model?.trim() || null;
          const sku = await this.resolveSku(variant, nextSlug, model ?? '');
          const position =
            variant.position !== undefined ? variant.position : fallbackPos++;

          await tx.insert(productVariants).values({
            productId: id,
            sku,
            size: variant.size ?? null,
            color: variant.color ?? null,
            model,
            price: variant.price ?? null,
            stock: variant.stock ?? 0,
            position,
          });
        }

        for (const imageId of input.deleteImageIds ?? []) {
          const [deleted] = await tx
            .delete(productImages)
            .where(
              and(
                eq(productImages.id, imageId),
                eq(productImages.productId, id),
              ),
            )
            .returning({ storageKey: productImages.storageKey });

          if (!deleted) {
            throw ApiException.notFound(`No image ${imageId} on product ${id}`);
          }

          if (deleted.storageKey !== null) {
            removedImageKeys.push(deleted.storageKey);
          }
        }

        for (const image of input.updateImages ?? []) {
          const updated = await tx
            .update(productImages)
            .set({
              ...(image.alt === undefined ? {} : { alt: image.alt }),
              ...(image.position === undefined
                ? {}
                : { position: image.position }),
            })
            .where(
              and(
                eq(productImages.id, image.id),
                eq(productImages.productId, id),
              ),
            )
            .returning({ id: productImages.id });

          if (updated.length === 0) {
            throw ApiException.notFound(
              `No image ${image.id} on product ${id}`,
            );
          }
        }

        for (const [index, image] of (input.createImages ?? []).entries()) {
          await tx.insert(productImages).values({
            productId: id,
            url: image.url,
            alt: image.alt ?? null,
            position: image.position ?? index,
          });
        }
      });
    } catch (error) {
      if (error instanceof ApiException) {
        throw error;
      }
      throw asConflictOrRethrow(
        error,
        'Duplicate slug, SKU, or variant combination on this product',
      );
    }

    // Delete physical files only after the DB transaction committed safely.
    for (const key of removedImageKeys) {
      await this.storage.remove(key);
    }

    return await this.catalog.getProductById(id);
  }

  async archiveProduct(id: string): Promise<void> {
    const archived = await this.db
      .update(products)
      .set({ status: 'archived', updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning({ id: products.id });

    if (archived.length === 0) {
      throw ApiException.notFound(`No product with the id ${id}`);
    }
  }

  /**
   * Rewrites product positions sequentially in a single parameterized UPDATE
   * inside one transaction. Normalizing every row handles legacy rows that all
   * start at position 0 so a single up/down click takes effect immediately.
   */
  async reorderProducts(productIds: string[]): Promise<void> {
    const unique = new Set(productIds);
    if (unique.size !== productIds.length) {
      throw ApiException.badRequest('productIds must not contain duplicates');
    }

    await this.db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: products.id })
        .from(products)
        .orderBy(asc(products.position), desc(products.createdAt));

      const existingIds = new Set(existing.map((row) => row.id));
      const unknown = productIds.find((id) => !existingIds.has(id));
      if (unknown !== undefined) {
        throw ApiException.badRequest(`No product with the id ${unknown}`);
      }

      const orderedIds = [
        ...productIds,
        ...existing.map((row) => row.id).filter((id) => !unique.has(id)),
      ];

      if (orderedIds.length === 0) {
        return;
      }

      const now = new Date();
      const values = sql.join(
        orderedIds.map((id, index) => sql`(${id}::uuid, ${index}::int)`),
        sql`, `,
      );

      await tx.execute(sql`
        update products as p
        set position = v.pos, updated_at = ${now}
        from (values ${values}) as v(id, pos)
        where p.id = v.id
      `);
    });
  }

  private async nextProductPosition(
    db: Pick<Database, 'select'> = this.db,
  ): Promise<number> {
    const [row] = await db
      .select({ highest: max(products.position) })
      .from(products);

    return row?.highest === null || row?.highest === undefined
      ? 0
      : row.highest + 1;
  }

  async createVariant(
    productId: string,
    input: CreateVariantDto,
  ): Promise<ProductDetailDto> {
    const product = await this.findProductOrFail(productId);

    if (input.sku !== undefined) {
      const existing = await this.findVariantBySku(input.sku);

      if (existing) {
        throw ApiException.conflict(`The SKU ${input.sku} is already used`);
      }
    }

    // Whitespace means "no model", the same as an empty string or null, so the
    // free-text field never stores padding.
    const model = input.model?.trim() || null;

    try {
      await this.db.insert(productVariants).values({
        productId,
        sku:
          input.sku ??
          (await this.generateSku(
            product.slug,
            input.size,
            input.color,
            model ?? undefined,
          )),
        size: input.size ?? null,
        color: input.color ?? null,
        model,
        price: input.price ?? null,
        stock: input.stock ?? 0,
        position: input.position ?? (await this.nextVariantPosition(productId)),
      });
    } catch (error) {
      throw asConflictOrRethrow(
        error,
        'This product already has a variant with that size, colour and model',
      );
    }

    return await this.catalog.getProductById(productId);
  }

  async updateVariant(
    productId: string,
    variantId: string,
    input: UpdateVariantDto,
  ): Promise<ProductDetailDto> {
    let updated: { id: string }[];

    try {
      updated = await this.db
        .update(productVariants)
        .set({
          ...(input.size === undefined ? {} : { size: input.size }),
          ...(input.color === undefined ? {} : { color: input.color }),
          ...(input.model === undefined
            ? {}
            : { model: input.model?.trim() || null }),
          ...(input.price === undefined ? {} : { price: input.price }),
          ...(input.stock === undefined ? {} : { stock: input.stock }),
          ...(input.position === undefined ? {} : { position: input.position }),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(productVariants.id, variantId),
            eq(productVariants.productId, productId),
          ),
        )
        .returning({ id: productVariants.id });
    } catch (error) {
      throw asConflictOrRethrow(
        error,
        'This product already has a variant with that size, colour and model',
      );
    }

    if (updated.length === 0) {
      throw ApiException.notFound(
        `No variant ${variantId} on product ${productId}`,
      );
    }

    return await this.catalog.getProductById(productId);
  }

  /**
   * Rewrites every variant's position to its index in `variantIds` inside one
   * transaction. Normalizing the whole list handles legacy rows that all share
   * position 0 so a single up/down click always moves immediately.
   */
  async reorderVariants(
    productId: string,
    variantIds: string[],
  ): Promise<ProductDetailDto> {
    await this.findProductOrFail(productId);

    const unique = new Set(variantIds);
    if (unique.size !== variantIds.length) {
      throw ApiException.badRequest('variantIds must not contain duplicates');
    }

    const existing = await this.db
      .select({ id: productVariants.id })
      .from(productVariants)
      .where(eq(productVariants.productId, productId));

    const existingIds = new Set(existing.map((row) => row.id));
    if (
      existingIds.size !== unique.size ||
      variantIds.some((id) => !existingIds.has(id))
    ) {
      throw ApiException.badRequest(
        'variantIds must match every variant on this product',
      );
    }

    const now = new Date();
    await this.db.transaction(async (tx) => {
      for (let index = 0; index < variantIds.length; index += 1) {
        const variantId = variantIds[index];
        if (!variantId) continue;
        await tx
          .update(productVariants)
          .set({ position: index, updatedAt: now })
          .where(
            and(
              eq(productVariants.id, variantId),
              eq(productVariants.productId, productId),
            ),
          );
      }
    });

    return await this.catalog.getProductById(productId);
  }

  /**
   * Hard delete is only safe while nothing references a variant. Once orders
   * exist this becomes an archive, the way products already are.
   */
  async deleteVariant(productId: string, variantId: string): Promise<void> {
    const deleted = await this.db
      .delete(productVariants)
      .where(
        and(
          eq(productVariants.id, variantId),
          eq(productVariants.productId, productId),
        ),
      )
      .returning({ id: productVariants.id });

    if (deleted.length === 0) {
      throw ApiException.notFound(
        `No variant ${variantId} on product ${productId}`,
      );
    }
  }

  async createImage(
    productId: string,
    input: CreateImageDto,
  ): Promise<ProductDetailDto> {
    await this.findProductOrFail(productId);

    await this.db.insert(productImages).values({
      productId,
      url: input.url,
      alt: input.alt ?? null,
      position: input.position ?? 0,
    });

    return await this.catalog.getProductById(productId);
  }

  async updateImage(
    productId: string,
    imageId: string,
    input: UpdateImageDto,
  ): Promise<ProductDetailDto> {
    const updated = await this.db
      .update(productImages)
      .set({
        ...(input.url === undefined ? {} : { url: input.url }),
        ...(input.alt === undefined ? {} : { alt: input.alt }),
        ...(input.position === undefined ? {} : { position: input.position }),
      })
      .where(
        and(
          eq(productImages.id, imageId),
          eq(productImages.productId, productId),
        ),
      )
      .returning({ id: productImages.id });

    if (updated.length === 0) {
      throw ApiException.notFound(
        `No image ${imageId} on product ${productId}`,
      );
    }

    return await this.catalog.getProductById(productId);
  }

  async deleteImage(productId: string, imageId: string): Promise<void> {
    const [deleted] = await this.db
      .delete(productImages)
      .where(
        and(
          eq(productImages.id, imageId),
          eq(productImages.productId, productId),
        ),
      )
      .returning({ storageKey: productImages.storageKey });

    if (!deleted) {
      throw ApiException.notFound(
        `No image ${imageId} on product ${productId}`,
      );
    }

    if (deleted.storageKey !== null) {
      await this.storage.remove(deleted.storageKey);
    }
  }

  /**
   * Stores the bytes and records the URL. The key is generated, so a filename
   * from a browser can never escape the storage root or overwrite anything.
   */
  async uploadImage(
    productId: string,
    file: UploadedImage,
  ): Promise<ProductDetailDto> {
    await this.findProductOrFail(productId);

    let optimized: OptimizedImage;

    try {
      optimized = await optimizeImage(file.buffer, file.mimetype);
    } catch {
      throw ApiException.unprocessableEntity(
        'The file is not a readable image, even though its type was allowed',
      );
    }

    const stored = await this.storage.put({
      key: productImageKey(optimized.contentType, randomUUID()),
      body: optimized.body,
      contentType: optimized.contentType,
    });

    await this.db.insert(productImages).values({
      productId,
      url: stored.url,
      storageKey: stored.key,
      position: await this.nextImagePosition(productId),
    });

    return await this.catalog.getProductById(productId);
  }

  private async nextVariantPosition(productId: string): Promise<number> {
    const [row] = await this.db
      .select({ highest: max(productVariants.position) })
      .from(productVariants)
      .where(eq(productVariants.productId, productId));

    return row?.highest === null || row?.highest === undefined
      ? 0
      : row.highest + 1;
  }

  private async nextImagePosition(productId: string): Promise<number> {
    const [counted] = await this.db
      .select({ total: count() })
      .from(productImages)
      .where(eq(productImages.productId, productId));

    return counted?.total ?? 0;
  }

  private resolveSku(
    variant: CreateVariantDto,
    productSlug: string,
    model: string = variant.model?.trim() ?? '',
  ): Promise<string> {
    return variant.sku === undefined
      ? this.generateSku(productSlug, variant.size, variant.color, model)
      : Promise.resolve(variant.sku);
  }

  private async generateSku(
    productSlug: string,
    size?: string,
    color?: string,
    model?: string,
  ): Promise<string> {
    const base = [productSlug, size, color, model]
      .filter((part): part is string => part !== undefined && part !== '')
      .map((part) => slugify(part))
      .join('-')
      .toUpperCase()
      .slice(0, 56);

    for (let attempt = 1; attempt <= SKU_SUFFIX_ATTEMPTS; attempt += 1) {
      const candidate = attempt === 1 ? base : `${base}-${attempt}`;

      if ((await this.findVariantBySku(candidate)) === undefined) {
        return candidate;
      }
    }

    throw new Error(`Could not find a free SKU for "${base}"`);
  }

  private async findVariantBySku(
    sku: string,
  ): Promise<{ id: string } | undefined> {
    const [variant] = await this.db
      .select({ id: productVariants.id })
      .from(productVariants)
      .where(eq(productVariants.sku, sku))
      .limit(1);

    return variant;
  }

  private async uniqueProductSlug(
    value: string,
    exceptProductId?: string,
  ): Promise<string> {
    return ensureUniqueSlug(value, async (candidate) => {
      const [taken] = await this.db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, candidate))
        .limit(1);

      return taken !== undefined && taken.id !== exceptProductId;
    });
  }

  private async uniqueCategorySlug(
    value: string,
    excludeId?: string,
  ): Promise<string> {
    return ensureUniqueSlug(value, async (candidate) => {
      const [taken] = await this.db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, candidate))
        .limit(1);

      return taken !== undefined && taken.id !== excludeId;
    });
  }

  private async findProductOrFail(id: string): Promise<{
    slug: string;
    preorderStartsAt: Date | null;
    preorderEndsAt: Date | null;
  }> {
    const [product] = await this.db
      .select({
        slug: products.slug,
        preorderStartsAt: products.preorderStartsAt,
        preorderEndsAt: products.preorderEndsAt,
      })
      .from(products)
      .where(eq(products.id, id))
      .limit(1);

    if (!product) {
      throw ApiException.notFound(`No product with the id ${id}`);
    }

    return product;
  }

  private async assertCategoryExists(id: string): Promise<void> {
    const [category] = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    if (!category) {
      throw ApiException.badRequest(`No category with the id ${id}`);
    }
  }
}

function asConflictOrRethrow(error: unknown, message: string): unknown {
  return isUniqueViolation(error) ? ApiException.conflict(message) : error;
}

function parseOptionalDate(value: string | null | undefined): Date | null {
  if (value === undefined || value === null || value.trim() === '') {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw ApiException.badRequest(`Invalid timestamp: "${value}"`);
  }
  return date;
}

function assertValidPreorderWindow(
  startsAt: Date | null,
  endsAt: Date | null,
): void {
  if (startsAt !== null && endsAt !== null && endsAt <= startsAt) {
    throw ApiException.badRequest(
      'Pre-order end date must be after start date',
    );
  }
}
