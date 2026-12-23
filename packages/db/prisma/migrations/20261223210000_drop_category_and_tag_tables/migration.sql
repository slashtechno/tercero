-- The live version no longer reads these (see 20261223200000_category_slug_on_place).
ALTER TABLE "Place" DROP COLUMN "categoryId";
DROP TABLE "PlaceTag";
DROP TABLE "Tag";
DROP TABLE "Category";

-- Stored suggestions and history still name the tags field, which was always empty.
UPDATE "Suggestion" SET "payload" = "payload" - 'tagSlugs' WHERE "payload" ? 'tagSlugs';
UPDATE "Suggestion" SET "appliedPayload" = "appliedPayload" - 'tagSlugs' WHERE "appliedPayload" ? 'tagSlugs';
UPDATE "PlaceEvent" SET "detail" = "detail" #- '{after,tagSlugs}' #- '{before,tagSlugs}'
  WHERE "detail"->'after' ? 'tagSlugs' OR "detail"->'before' ? 'tagSlugs';
