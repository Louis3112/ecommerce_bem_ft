import { Inject, Injectable } from '@nestjs/common';
import {
  and,
  asc,
  desc,
  eq,
  exists,
  gt,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  or,
  sql,
} from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { ApiException } from '@/shared/http/exception.js';
import type { PaginatedData } from '@/shared/pagination/pagination.dto.js';
import { paginate } from '@/shared/pagination/pagination.dto.js';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { categories } from '@/platform/database/schema/categories.js';
import { productImages } from '@/platform/database/schema/product-images.js';
import { productVariants } from '@/platform/database/schema/product-variants.js';
import type {
  ProductSaleType,
  ProductStatus,
} from '@/platform/database/schema/products.js';
import {
  isPreorderWindowOpen,
  isVariantSellable,
  products,
} from '@/platform/database/schema/products.js';
import { escapeLikePattern } from '@/shared/text/like.js';
import type { CategoryDto } from './dto/category.dto.js';
import type {
  AdminProductQueryDto,
  ProductQueryDto,
  ProductSort,
} from './dto/product.dto.js';
import type {
  ProductDetailDto,
  ProductSummaryDto,
  VariantDto,
} from './dto/product.dto.js';
import type { ProductImageRow } from '@/platform/database/schema/product-images.js';
import type { ProductVariantRow } from '@/platform/database/schema/product-variants.js';

interface ListOptions {
  /** True for the public catalogue, which never shows drafts or archived items. */
  publishedOnly: boolean;
}

interface ProductListRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: ProductStatus;
  saleType: ProductSaleType;
  preorderStartsAt: Date | null;
  preorderEndsAt: Date | null;
  preorderNote: string | null;
  basePrice: number;
  position: number;
  createdAt: Date;
  updatedAt: Date;
  categoryName: string | null;
  categorySlug: string | null;
}

const PRODUCT_COLUMNS = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  description: products.description,
  status: products.status,
  saleType: products.saleType,
  preorderStartsAt: products.preorderStartsAt,
  preorderEndsAt: products.preorderEndsAt,
  preorderNote: products.preorderNote,
  basePrice: products.basePrice,
  position: products.position,
  createdAt: products.createdAt,
  updatedAt: products.updatedAt,
  categoryName: categories.name,
  categorySlug: categories.slug,
};

@Injectable()
export class CatalogService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async listCategories(): Promise<CategoryDto[]> {
    const rows = await this.db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        sortOrder: categories.sortOrder,
        productCount: sql<number>`count(${products.id})::int`,
      })
      .from(categories)
      .leftJoin(
        products,
        and(
          eq(products.categoryId, categories.id),
          eq(products.status, 'published'),
        ),
      )
      .groupBy(categories.id)
      .orderBy(asc(categories.sortOrder), asc(categories.name));

    return rows;
  }

  async listProducts(
    query: ProductQueryDto | AdminProductQueryDto,
    options: ListOptions,
  ): Promise<PaginatedData<ProductSummaryDto>> {
    const conditions = await this.buildConditions(query, options);
    const where = and(...conditions);

    const rows = await this.db
      .select(PRODUCT_COLUMNS)
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(where)
      .orderBy(...this.orderFor(query.sort))
      .limit(query.perPage)
      .offset(query.offset);

    const [counted] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(where);

    const ids = rows.map((row) => row.id);
    const [variants, images] = await Promise.all([
      ids.length === 0 ? [] : this.variantsFor(ids),
      ids.length === 0 ? [] : this.imagesFor(ids),
    ]);

    const summaries = rows.map((row) => this.toSummary(row, variants, images));

    return paginate(summaries, counted?.total ?? 0, query);
  }

  async getPublishedProduct(slug: string): Promise<ProductDetailDto> {
    const [row] = await this.db
      .select(PRODUCT_COLUMNS)
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(eq(products.slug, slug), eq(products.status, 'published')))
      .limit(1);

    if (!row) {
      throw ApiException.notFound(
        `No published product with the slug "${slug}"`,
      );
    }

    return this.toDetail(row);
  }

  async getProductById(id: string): Promise<ProductDetailDto> {
    const [row] = await this.db
      .select(PRODUCT_COLUMNS)
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.id, id))
      .limit(1);

    if (!row) {
      throw ApiException.notFound(`No product with the id ${id}`);
    }

    return this.toDetail(row);
  }

  private async buildConditions(
    query: ProductQueryDto | AdminProductQueryDto,
    options: ListOptions,
  ): Promise<SQL[]> {
    const conditions: SQL[] = [];

    if (options.publishedOnly) {
      conditions.push(eq(products.status, 'published'));
    } else {
      const requested = (query as AdminProductQueryDto).status;

      if (requested !== undefined) {
        conditions.push(eq(products.status, requested));
      }
    }

    if (query.category !== undefined && query.category !== '') {
      const [category] = await this.db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, query.category))
        .limit(1);

      conditions.push(
        category === undefined
          ? sql`false`
          : eq(products.categoryId, category.id),
      );
    }

    if (query.search !== undefined && query.search !== '') {
      conditions.push(
        ilike(products.name, `%${escapeLikePattern(query.search)}%`),
      );
    }

    if (query.size !== undefined && query.size !== '') {
      const now = new Date();
      conditions.push(
        exists(
          this.db
            .select({ present: sql`1` })
            .from(productVariants)
            .where(
              and(
                eq(productVariants.productId, products.id),
                eq(productVariants.size, query.size),
                or(
                  and(
                    eq(products.saleType, 'ready_stock'),
                    gt(productVariants.stock, 0),
                  ),
                  and(
                    eq(products.saleType, 'preorder'),
                    or(
                      isNull(products.preorderStartsAt),
                      lte(products.preorderStartsAt, now),
                    ),
                    or(
                      isNull(products.preorderEndsAt),
                      gte(products.preorderEndsAt, now),
                    ),
                  ),
                ),
              ),
            ),
        ),
      );
    }

    return conditions;
  }

  private orderFor(sort: ProductSort | undefined): SQL[] {
    switch (sort) {
      case 'name':
        return [asc(products.name)];
      case 'price_asc':
        return [asc(products.basePrice)];
      case 'price_desc':
        return [desc(products.basePrice)];
      case 'newest':
        return [desc(products.createdAt)];
      default:
        return [asc(products.position), desc(products.createdAt)];
    }
  }

  private variantsFor(productIds: string[]): Promise<ProductVariantRow[]> {
    return this.db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.productId, productIds))
      .orderBy(asc(productVariants.position), asc(productVariants.sku));
  }

  private imagesFor(productIds: string[]): Promise<ProductImageRow[]> {
    return this.db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.position), asc(productImages.createdAt));
  }

  private toSummary(
    row: ProductListRow,
    variants: ProductVariantRow[],
    images: ProductImageRow[],
  ): ProductSummaryDto {
    const mine = variants.filter((variant) => variant.productId === row.id);
    const now = new Date();
    const preorderOpen =
      row.saleType === 'preorder' && isPreorderWindowOpen(row, now);

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      position: row.position,
      priceFrom: priceFrom(row.basePrice, mine),
      inStock: mine.some((variant) =>
        isVariantSellable(row, variant.stock, 1, now),
      ),
      saleType: row.saleType,
      preorderOpen,
      preorderStartsAt: row.preorderStartsAt?.toISOString() ?? null,
      preorderEndsAt: row.preorderEndsAt?.toISOString() ?? null,
      preorderNote: row.preorderNote,
      categoryName: row.categoryName,
      categorySlug: row.categorySlug,
      primaryImageUrl:
        images.find((image) => image.productId === row.id)?.url ?? null,
    };
  }

  private async toDetail(row: ProductListRow): Promise<ProductDetailDto> {
    const [variants, images] = await Promise.all([
      this.variantsFor([row.id]),
      this.imagesFor([row.id]),
    ]);
    const now = new Date();
    const preorderOpen =
      row.saleType === 'preorder' && isPreorderWindowOpen(row, now);

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      status: row.status,
      basePrice: row.basePrice,
      position: row.position,
      priceFrom: priceFrom(row.basePrice, variants),
      inStock: variants.some((variant) =>
        isVariantSellable(row, variant.stock, 1, now),
      ),
      saleType: row.saleType,
      preorderOpen,
      preorderStartsAt: row.preorderStartsAt?.toISOString() ?? null,
      preorderEndsAt: row.preorderEndsAt?.toISOString() ?? null,
      preorderNote: row.preorderNote,
      categoryName: row.categoryName,
      categorySlug: row.categorySlug,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      variants: variants.map((variant) =>
        toVariantDto(variant, row.basePrice, row, now),
      ),
      images: images.map((image) => ({
        id: image.id,
        url: image.url,
        alt: image.alt,
        position: image.position,
      })),
      sizes: [
        ...new Set(variants.map((variant) => variant.size).filter(isSize)),
      ],
    };
  }
}

function isSize(value: string | null): value is string {
  return value !== null && value !== '';
}

export function toVariantDto(
  row: ProductVariantRow,
  basePrice: number,
  product: {
    saleType: ProductSaleType;
    preorderStartsAt: Date | null;
    preorderEndsAt: Date | null;
  } = { saleType: 'ready_stock', preorderStartsAt: null, preorderEndsAt: null },
  now: Date = new Date(),
): VariantDto {
  return {
    id: row.id,
    sku: row.sku,
    size: row.size,
    color: row.color,
    model: row.model,
    price: row.price ?? basePrice,
    stock: row.stock,
    available: isVariantSellable(product, row.stock, 1, now),
    position: row.position,
  };
}

export function priceFrom(
  basePrice: number,
  variants: ProductVariantRow[],
): number {
  if (variants.length === 0) {
    return basePrice;
  }

  return Math.min(...variants.map((variant) => variant.price ?? basePrice));
}
