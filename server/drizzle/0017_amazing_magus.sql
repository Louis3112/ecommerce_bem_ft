ALTER TABLE "product_variants" DROP CONSTRAINT "product_variants_product_size_color_unique";--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "model" varchar(32);--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "model" varchar(32);--> statement-breakpoint
CREATE UNIQUE INDEX "product_variants_product_size_color_model_unique" ON "product_variants" USING btree ("product_id","size","color",coalesce("model", ''));