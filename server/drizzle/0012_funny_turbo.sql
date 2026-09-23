CREATE TABLE "vouchers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(32) NOT NULL,
	"percent_off" integer,
	"amount_off" integer,
	"min_subtotal" integer DEFAULT 0 NOT NULL,
	"max_uses" integer,
	"used_count" integer DEFAULT 0 NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vouchers_code_unique" UNIQUE("code"),
	CONSTRAINT "vouchers_exactly_one_kind" CHECK (num_nonnulls("vouchers"."percent_off", "vouchers"."amount_off") = 1),
	CONSTRAINT "vouchers_percent_range" CHECK ("vouchers"."percent_off" is null or ("vouchers"."percent_off" between 1 and 100)),
	CONSTRAINT "vouchers_amount_positive" CHECK ("vouchers"."amount_off" is null or "vouchers"."amount_off" > 0),
	CONSTRAINT "vouchers_min_non_negative" CHECK ("vouchers"."min_subtotal" >= 0),
	CONSTRAINT "vouchers_uses_non_negative" CHECK ("vouchers"."used_count" >= 0 and ("vouchers"."max_uses" is null or "vouchers"."max_uses" > 0))
);
--> statement-breakpoint
ALTER TABLE "orders" DROP CONSTRAINT "orders_total_matches";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "discount_amount" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "voucher_code" varchar(32);--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_discount_non_negative" CHECK ("orders"."discount_amount" >= 0 and "orders"."discount_amount" <= "orders"."subtotal");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_total_matches" CHECK ("orders"."total" = "orders"."subtotal" - "orders"."discount_amount" + "orders"."shipping_fee");