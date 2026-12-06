import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { ApiException } from '@/shared/http/exception.js';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { cartItems } from '@/platform/database/schema/cart-items.js';
import { carts } from '@/platform/database/schema/carts.js';
import { productImages } from '@/platform/database/schema/product-images.js';
import { productVariants } from '@/platform/database/schema/product-variants.js';
import {
  isPreorderWindowOpen,
  isVariantSellable,
  products,
  type ProductSaleType,
} from '@/platform/database/schema/products.js';
import {
  MAX_LINE_QUANTITY,
  type AddCartItemDto,
  type CartDto,
  type CartItemDto,
} from './dto/cart.dto.js';

interface VariantContext {
  variantId: string;
  sku: string;
  size: string | null;
  color: string | null;
  model: string | null;
  variantPrice: number | null;
  stock: number;
  productId: string;
  productName: string;
  productSlug: string;
  basePrice: number;
  productStatus: string;
}

/** A fresh object each time, so callers can never mutate a shared literal. */
const EMPTY_CART = (): CartDto => ({
  items: [],
  subtotal: 0,
  itemCount: 0,
  hasUnavailableItems: false,
  hasMixedSaleTypes: false,
});

@Injectable()
export class CartService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async getCart(userId: string): Promise<CartDto> {
    const cart = await this.findCart(userId);

    if (!cart) {
      return EMPTY_CART();
    }

    const lines = await this.db
      .select({
        quantity: cartItems.quantity,
        variantId: productVariants.id,
        sku: productVariants.sku,
        size: productVariants.size,
        color: productVariants.color,
        model: productVariants.model,
        variantPrice: productVariants.price,
        stock: productVariants.stock,
        productId: products.id,
        productName: products.name,
        productSlug: products.slug,
        basePrice: products.basePrice,
        productStatus: products.status,
        saleType: products.saleType,
        preorderStartsAt: products.preorderStartsAt,
        preorderEndsAt: products.preorderEndsAt,
        preorderNote: products.preorderNote,
      })
      .from(cartItems)
      .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(eq(cartItems.cartId, cart.id))
      .orderBy(asc(cartItems.createdAt));

    if (lines.length === 0) {
      return EMPTY_CART();
    }

    const images = await this.primaryImages(
      lines.map((line) => line.productId),
    );
    const now = new Date();

    return buildCart(
      lines.map((line) => {
        const unitPrice = line.variantPrice ?? line.basePrice;

        return {
          variantId: line.variantId,
          sku: line.sku,
          productName: line.productName,
          productSlug: line.productSlug,
          size: line.size,
          color: line.color,
          model: line.model,
          imageUrl: images.get(line.productId) ?? null,
          quantity: line.quantity,
          unitPrice,
          lineTotal: unitPrice * line.quantity,
          stock: line.stock,
          available:
            line.productStatus === 'published' &&
            isVariantSellable(line, line.stock, line.quantity, now),
          saleType: line.saleType,
          preorderEndsAt: line.preorderEndsAt?.toISOString() ?? null,
          preorderNote: line.preorderNote,
        };
      }),
    );
  }

  /** Adding the same variant again increments the line rather than duplicating it. */
  async addItem(userId: string, input: AddCartItemDto): Promise<CartDto> {
    const context = await this.loadVariant(input.variantId);

    if (!context) {
      throw ApiException.notFound(`No variant with the id ${input.variantId}`);
    }

    if (context.productStatus !== 'published') {
      throw ApiException.conflict('This product is not available');
    }

    await this.db.transaction(async (tx) => {
      const cartId = await this.ensureCartIn(tx, userId);
      await tx.execute(sql`set local lock_timeout = '8s'`);

      const [existing] = await tx
        .execute<{ quantity: number }>(
          sql`
        select quantity from cart_items
        where cart_id = ${cartId} and variant_id = ${input.variantId}
        limit 1 for update
      `,
        )
        .then((result) => result.rows);

      const quantity = (existing?.quantity ?? 0) + (input.quantity ?? 1);

      if (quantity > MAX_LINE_QUANTITY) {
        throw ApiException.conflict(
          `Maximum ${MAX_LINE_QUANTITY} items per variant`,
        );
      }

      await this.assertStockIn(tx, input.variantId, quantity);

      await tx
        .insert(cartItems)
        .values({ cartId, variantId: input.variantId, quantity })
        .onConflictDoUpdate({
          target: [cartItems.cartId, cartItems.variantId],
          set: { quantity, updatedAt: new Date() },
        });
    });

    return this.getCart(userId);
  }

  async updateItem(
    userId: string,
    variantId: string,
    quantity: number,
  ): Promise<CartDto> {
    await this.db.transaction(async (tx) => {
      const cart = await this.findCartIn(tx, userId);

      if (!cart) {
        throw ApiException.notFound(`Variant ${variantId} is not in the cart`);
      }

      const [line] = await tx
        .execute<{ id: string }>(
          sql`
        select id from cart_items
        where cart_id = ${cart.id} and variant_id = ${variantId}
        limit 1 for update
      `,
        )
        .then((result) => result.rows);

      if (!line) {
        throw ApiException.notFound(`Variant ${variantId} is not in the cart`);
      }

      await this.assertStockIn(tx, variantId, quantity);

      await tx
        .update(cartItems)
        .set({ quantity, updatedAt: new Date() })
        .where(eq(cartItems.id, line.id));
    });

    return this.getCart(userId);
  }

  async removeItem(userId: string, variantId: string): Promise<void> {
    const cart = await this.findCart(userId);

    if (!cart) {
      return;
    }

    await this.db
      .delete(cartItems)
      .where(
        and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, variantId)),
      );
  }

  async clear(userId: string): Promise<void> {
    const cart = await this.findCart(userId);

    if (!cart) {
      return;
    }

    await this.db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
  }

  private async findCart(userId: string): Promise<{ id: string } | undefined> {
    const [cart] = await this.db
      .select({ id: carts.id })
      .from(carts)
      .where(eq(carts.userId, userId))
      .limit(1);

    return cart;
  }

  private async findCartIn(
    tx: Pick<Database, 'select'>,
    userId: string,
  ): Promise<{ id: string } | undefined> {
    const [cart] = await tx
      .select({ id: carts.id })
      .from(carts)
      .where(eq(carts.userId, userId))
      .limit(1);

    return cart;
  }

  private async ensureCart(userId: string): Promise<string> {
    const [cart] = await this.db
      .insert(carts)
      .values({ userId })
      .onConflictDoUpdate({
        target: carts.userId,
        set: { updatedAt: new Date() },
      })
      .returning({ id: carts.id });

    if (!cart) {
      throw new Error('upsert into carts returned no row');
    }

    return cart.id;
  }

  private async ensureCartIn(
    tx: Pick<Database, 'insert'>,
    userId: string,
  ): Promise<string> {
    const [cart] = await tx
      .insert(carts)
      .values({ userId })
      .onConflictDoUpdate({
        target: carts.userId,
        set: { updatedAt: new Date() },
      })
      .returning({ id: carts.id });

    if (!cart) {
      throw new Error('upsert into carts returned no row');
    }

    return cart.id;
  }

  private async loadVariant(
    variantId: string,
  ): Promise<VariantContext | undefined> {
    const [row] = await this.db
      .select({
        variantId: productVariants.id,
        sku: productVariants.sku,
        size: productVariants.size,
        color: productVariants.color,
        model: productVariants.model,
        variantPrice: productVariants.price,
        stock: productVariants.stock,
        productId: products.id,
        productName: products.name,
        productSlug: products.slug,
        basePrice: products.basePrice,
        productStatus: products.status,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(eq(productVariants.id, variantId))
      .limit(1);

    return row;
  }

  private assertStock(context: VariantContext, quantity: number): void {
    if (quantity > context.stock) {
      throw ApiException.conflict(
        context.stock === 0
          ? `${context.productName} is out of stock`
          : `Only ${context.stock} left of ${context.productName}`,
      );
    }
  }

  private async assertStockIn(
    tx: Pick<Database, 'select' | 'execute'>,
    variantId: string,
    quantity: number,
  ): Promise<void> {
    const locked = await tx.execute<{
      stock: number;
      product_name: string;
      product_status: string;
      sale_type: ProductSaleType;
      preorder_starts_at: Date | null;
      preorder_ends_at: Date | null;
    }>(sql`
      select
        v.stock as stock,
        p.name as product_name,
        p.status as product_status,
        p.sale_type as sale_type,
        p.preorder_starts_at as preorder_starts_at,
        p.preorder_ends_at as preorder_ends_at
      from product_variants v
      inner join products p on p.id = v.product_id
      where v.id = ${variantId}
      limit 1 for update
    `);

    const [row] = locked.rows;

    if (!row) {
      throw ApiException.notFound(`No variant with the id ${variantId}`);
    }

    if (row.product_status !== 'published') {
      throw ApiException.conflict('This product is not available');
    }

    if (row.sale_type === 'preorder') {
      const startsAt = row.preorder_starts_at
        ? new Date(row.preorder_starts_at)
        : null;
      const endsAt = row.preorder_ends_at
        ? new Date(row.preorder_ends_at)
        : null;
      if (
        !isPreorderWindowOpen({
          preorderStartsAt: startsAt,
          preorderEndsAt: endsAt,
        })
      ) {
        throw ApiException.conflict(
          `Pre-order for ${row.product_name} is not open`,
        );
      }
      return;
    }

    if (quantity > row.stock) {
      throw ApiException.conflict(
        row.stock === 0
          ? `${row.product_name} is out of stock`
          : `Only ${row.stock} left of ${row.product_name}`,
      );
    }
  }

  private async primaryImages(
    productIds: string[],
  ): Promise<Map<string, string>> {
    const rows = await this.db
      .select({ productId: productImages.productId, url: productImages.url })
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.position), asc(productImages.createdAt));

    const first = new Map<string, string>();

    for (const row of rows) {
      if (!first.has(row.productId)) {
        first.set(row.productId, row.url);
      }
    }

    return first;
  }
}

function buildCart(items: CartItemDto[]): CartDto {
  const saleTypes = new Set(items.map((item) => item.saleType));
  return {
    items,
    subtotal: items.reduce(
      (total, item) => total + item.unitPrice * item.quantity,
      0,
    ),
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    hasUnavailableItems: items.some((item) => !item.available),
    hasMixedSaleTypes: saleTypes.size > 1,
  };
}
