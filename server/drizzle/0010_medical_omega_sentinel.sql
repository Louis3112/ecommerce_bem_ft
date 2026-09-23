ALTER TABLE "orders" ADD COLUMN "receipt_url" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "receipt_storage_key" varchar(255);--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "receipt_uploaded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "pickup_code" varchar(12);--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "nudge_sent_at" timestamp with time zone;