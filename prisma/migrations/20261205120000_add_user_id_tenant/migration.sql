-- Multi-tenant: every client, product, sale and bag now belongs to a user.
--
-- The column is created nullable first, existing rows are assigned to the
-- oldest user (the shop owner from the single-tenant era), and only then is
-- NOT NULL enforced. Adding it as NOT NULL straight away fails on any
-- database that already holds data ("column user_id contains null values").

-- AlterTable
ALTER TABLE "clients" ADD COLUMN "user_id" TEXT;
ALTER TABLE "products" ADD COLUMN "user_id" TEXT;
ALTER TABLE "sales" ADD COLUMN "user_id" TEXT;
ALTER TABLE "bags" ADD COLUMN "user_id" TEXT;

-- Backfill existing rows
DO $$
DECLARE
  owner_id TEXT;
BEGIN
  SELECT "id" INTO owner_id FROM "users" ORDER BY "created_at" ASC LIMIT 1;

  IF owner_id IS NULL THEN
    IF EXISTS (SELECT 1 FROM "clients")
      OR EXISTS (SELECT 1 FROM "products")
      OR EXISTS (SELECT 1 FROM "sales")
      OR EXISTS (SELECT 1 FROM "bags") THEN
      RAISE EXCEPTION 'add_user_id_tenant: existing data found but no user to own it; create a user before running this migration';
    END IF;
  ELSE
    UPDATE "clients" SET "user_id" = owner_id WHERE "user_id" IS NULL;
    UPDATE "products" SET "user_id" = owner_id WHERE "user_id" IS NULL;
    UPDATE "sales" SET "user_id" = owner_id WHERE "user_id" IS NULL;
    UPDATE "bags" SET "user_id" = owner_id WHERE "user_id" IS NULL;
  END IF;
END $$;

-- Enforce NOT NULL
ALTER TABLE "clients" ALTER COLUMN "user_id" SET NOT NULL;
ALTER TABLE "products" ALTER COLUMN "user_id" SET NOT NULL;
ALTER TABLE "sales" ALTER COLUMN "user_id" SET NOT NULL;
ALTER TABLE "bags" ALTER COLUMN "user_id" SET NOT NULL;

-- CreateIndex
CREATE INDEX "clients_user_id_idx" ON "clients"("user_id");

-- CreateIndex
CREATE INDEX "products_user_id_idx" ON "products"("user_id");

-- CreateIndex
CREATE INDEX "sales_user_id_idx" ON "sales"("user_id");

-- CreateIndex
CREATE INDEX "bags_user_id_idx" ON "bags"("user_id");

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bags" ADD CONSTRAINT "bags_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
