-- Categories are a list in the code (registries/categories.ts), so a place only stores the slug.
-- The old column and tables go in the next release: the version that is live while this runs still reads them.
ALTER TABLE "Place" ADD COLUMN "categorySlug" TEXT;
UPDATE "Place" SET "categorySlug" = "Category"."slug" FROM "Category" WHERE "Category"."id" = "Place"."categoryId";
ALTER TABLE "Place" ALTER COLUMN "categorySlug" SET NOT NULL;
ALTER TABLE "Place" ALTER COLUMN "categoryId" DROP NOT NULL;
