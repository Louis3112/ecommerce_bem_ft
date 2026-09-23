CREATE TABLE "store_settings" (
	"key" varchar(80) PRIMARY KEY NOT NULL,
	"value" varchar(500) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "store_settings_unpaid_ttl_bounds" CHECK (("store_settings"."key" <> 'unpaid_order_ttl_hours' or ("store_settings"."value" ~ '^[0-9]+$' and "store_settings"."value"::int between 1 and 720))),
	CONSTRAINT "store_settings_reset_ttl_bounds" CHECK (("store_settings"."key" <> 'password_reset_ttl_minutes' or ("store_settings"."value" ~ '^[0-9]+$' and "store_settings"."value"::int between 5 and 1440)))
);
