CREATE TYPE "public"."product_sale_type" AS ENUM('ready_stock', 'preorder');--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "sale_type" "product_sale_type" DEFAULT 'ready_stock' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "sale_type" "product_sale_type" DEFAULT 'ready_stock' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "preorder_starts_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "preorder_ends_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "preorder_note" varchar(300);--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_preorder_window_valid" CHECK ("products"."preorder_starts_at" is null or "products"."preorder_ends_at" is null or "products"."preorder_ends_at" > "products"."preorder_starts_at");