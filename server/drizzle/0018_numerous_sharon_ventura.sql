-- pickup_code became unique only here, and production data predates the rule:
-- the code used to be non-unique, so an existing database can hold the same
-- code on two orders. Drizzle runs this file in one transaction, so the
-- ALTER below would abort and block boot. Keep the oldest order of each
-- colliding group untouched and suffix the rest deterministically. A suffix
-- overflows the six-character format the counter expects, so the row keeps its
-- code readable and unique; hand the buyer the suffixed code (or check the
-- order number) if the original duplicate shows up at pickup. This is a
-- no-op on a clean database and on a re-run, because nothing collides then.
UPDATE "orders"
SET "pickup_code" = "orders"."pickup_code" || '-' || "duplicates"."dedupe_rank"
FROM (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "pickup_code"
      ORDER BY "created_at", "id"
    ) AS "dedupe_rank"
  FROM "orders"
  WHERE "pickup_code" IS NOT NULL
) AS "duplicates"
WHERE "orders"."id" = "duplicates"."id" AND "duplicates"."dedupe_rank" > 1;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_pickup_code_unique" UNIQUE("pickup_code");
