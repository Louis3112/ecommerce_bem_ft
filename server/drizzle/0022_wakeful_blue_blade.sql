ALTER TABLE "products" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "products_status_position_idx" ON "products" USING btree ("status","position","created_at");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_position_non_negative" CHECK ("products"."position" >= 0);