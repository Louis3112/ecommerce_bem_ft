import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema/index.js';
import { categories } from './schema/categories.js';
import { deliveryZones } from './schema/delivery-zones.js';
import { productImages } from './schema/product-images.js';
import { productVariants } from './schema/product-variants.js';
import { products } from './schema/products.js';

/**
 * Development seed. Idempotent: categories and products are matched by slug,
 * variants by SKU, and images are only inserted when a product has none. Running
 * it twice leaves the same rows rather than doubling them.
 */
interface SeedVariant {
  size?: string;
  color?: string;
  model?: string;
  stock: number;
  price?: number;
}

interface SeedProduct {
  category: string;
  slug: string;
  name: string;
  description: string;
  basePrice: number;
  images: string[];
  variants: SeedVariant[];
}

const SEED_CATEGORIES = [
  { name: 'Apparel', slug: 'apparel', sortOrder: 10 },
  { name: 'Accessories', slug: 'accessories', sortOrder: 20 },
  { name: 'Stationery', slug: 'stationery', sortOrder: 30 },
];

const SEED_ZONES = [
  { name: 'Dalam kampus', fee: 5000, sortOrder: 10 },
  { name: 'Surabaya', fee: 15000, sortOrder: 20 },
  { name: 'Luar Surabaya', fee: 30000, sortOrder: 30 },
];

const SEED_PRODUCTS: SeedProduct[] = [
  {
    category: 'apparel',
    slug: 'faculty-hoodie',
    name: 'Faculty Hoodie',
    description: 'Heavyweight cotton fleece with an embroidered faculty logo.',
    basePrice: 149000,
    images: ['https://placehold.co/800x800?text=Faculty+Hoodie'],
    variants: [
      { size: 'S', color: 'Black', stock: 8 },
      { size: 'M', color: 'Black', stock: 14 },
      { size: 'L', color: 'Black', stock: 11 },
      { size: 'XL', color: 'Black', stock: 4 },
    ],
  },
  {
    category: 'apparel',
    slug: 'faculty-t-shirt',
    name: 'Faculty T-Shirt',
    description: 'Combed cotton tee, screen printed front and back.',
    basePrice: 89000,
    images: ['https://placehold.co/800x800?text=Faculty+T-Shirt'],
    variants: [
      { size: 'S', color: 'White', stock: 20 },
      { size: 'M', color: 'White', stock: 25 },
      { size: 'L', color: 'White', stock: 18 },
      { size: 'M', color: 'Navy', stock: 6 },
    ],
  },
  {
    category: 'apparel',
    slug: 'faculty-workshirt',
    name: 'Faculty Workshirt',
    description:
      'Twill workshirt with a chest pocket, regular or oversized cut.',
    basePrice: 179000,
    images: ['https://placehold.co/800x800?text=Faculty+Workshirt'],
    variants: [
      { size: 'M', color: 'Khaki', model: 'Regular', stock: 7 },
      { size: 'L', color: 'Khaki', model: 'Regular', stock: 9 },
      { size: 'L', color: 'Khaki', model: 'Oversized', stock: 5 },
    ],
  },
  {
    category: 'accessories',
    slug: 'canvas-tote-bag',
    name: 'Canvas Tote Bag',
    description: '12 oz canvas tote with a reinforced handle.',
    basePrice: 65000,
    images: ['https://placehold.co/800x800?text=Tote+Bag'],
    variants: [{ stock: 25 }],
  },
  {
    category: 'accessories',
    slug: 'lanyard',
    name: 'Lanyard',
    description: 'Woven lanyard with a safety clip and card holder.',
    basePrice: 25000,
    images: ['https://placehold.co/800x800?text=Lanyard'],
    variants: [{ stock: 60 }],
  },
  {
    category: 'accessories',
    slug: 'stainless-tumbler',
    name: 'Stainless Tumbler',
    description: '500 ml double wall tumbler, keeps drinks cold for 12 hours.',
    basePrice: 125000,
    images: ['https://placehold.co/800x800?text=Tumbler'],
    variants: [
      { color: 'Matte Black', stock: 15 },
      { color: 'Limited Gold', stock: 3, price: 165000 },
    ],
  },
  {
    category: 'stationery',
    slug: 'sticker-pack',
    name: 'Sticker Pack',
    description: 'Six die cut vinyl stickers, weather resistant.',
    basePrice: 15000,
    images: ['https://placehold.co/800x800?text=Sticker+Pack'],
    variants: [{ stock: 100 }],
  },
  {
    category: 'accessories',
    slug: 'acrylic-keychain',
    name: 'Acrylic Keychain',
    description: 'Double sided acrylic keychain with a metal ring.',
    basePrice: 20000,
    images: ['https://placehold.co/800x800?text=Keychain'],
    variants: [{ stock: 40 }],
  },
];

function skuFor(slug: string, variant: SeedVariant): string {
  return [slug, variant.size, variant.color, variant.model]
    .filter((part): part is string => part !== undefined)
    .join('-')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is required to seed, run it through `bun run db:seed`',
    );
  }

  const pool = new Pool({ connectionString });
  const db = drizzle(pool, { schema });

  try {
    const categoryIds = new Map<string, string>();

    for (const category of SEED_CATEGORIES) {
      const [row] = await db
        .insert(categories)
        .values(category)
        .onConflictDoUpdate({
          target: categories.slug,
          set: {
            name: category.name,
            sortOrder: category.sortOrder,
            updatedAt: new Date(),
          },
        })
        .returning({ id: categories.id, slug: categories.slug });

      if (row) {
        categoryIds.set(row.slug, row.id);
      }
    }

    for (const zone of SEED_ZONES) {
      await db
        .insert(deliveryZones)
        .values(zone)
        .onConflictDoUpdate({
          target: deliveryZones.name,
          set: {
            fee: zone.fee,
            sortOrder: zone.sortOrder,
            updatedAt: new Date(),
          },
        });
    }

    let variantCount = 0;

    for (const item of SEED_PRODUCTS) {
      const [product] = await db
        .insert(products)
        .values({
          slug: item.slug,
          name: item.name,
          description: item.description,
          basePrice: item.basePrice,
          categoryId: categoryIds.get(item.category) ?? null,
          status: 'published',
        })
        .onConflictDoUpdate({
          target: products.slug,
          set: {
            name: item.name,
            description: item.description,
            basePrice: item.basePrice,
            categoryId: categoryIds.get(item.category) ?? null,
            status: 'published',
            updatedAt: new Date(),
          },
        })
        .returning({ id: products.id, slug: products.slug });

      if (!product) {
        continue;
      }

      for (const [index, variant] of item.variants.entries()) {
        await db
          .insert(productVariants)
          .values({
            productId: product.id,
            sku: skuFor(item.slug, variant),
            size: variant.size ?? null,
            color: variant.color ?? null,
            model: variant.model ?? null,
            price: variant.price ?? null,
            stock: variant.stock,
            position: index,
          })
          .onConflictDoUpdate({
            target: productVariants.sku,
            set: {
              stock: variant.stock,
              position: index,
              updatedAt: new Date(),
            },
          });

        variantCount += 1;
      }

      const existingImages = await db
        .select({ id: productImages.id })
        .from(productImages)
        .where(eq(productImages.productId, product.id))
        .limit(1);

      if (existingImages.length === 0) {
        for (const [index, url] of item.images.entries()) {
          await db.insert(productImages).values({
            productId: product.id,
            url,
            alt: item.name,
            position: index,
          });
        }
      }
    }

    process.stdout.write(
      `seeded ${SEED_CATEGORIES.length} categories, ${SEED_PRODUCTS.length} products, ${variantCount} variants, ${SEED_ZONES.length} delivery zones\n`,
    );
  } finally {
    await pool.end();
  }
}

await main();
