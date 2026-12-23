-- Places are no longer merged. A duplicate that was merged is a removed place now. "mergedIntoId" goes in the next
-- deploy: the version that runs while this one is built still reads it.
ALTER TABLE "Place" DROP CONSTRAINT "Place_mergedIntoId_fkey";

-- The history of the duplicate says that it was removed. The place that stayed did not change.
UPDATE "PlaceEvent" SET "kind" = 'STATUS_CHANGED', "detail" = '{"from": "PUBLISHED", "to": "REMOVED"}'
  WHERE "kind" = 'MERGED' AND "detail"->>'role' = 'source';
DELETE FROM "PlaceEvent" WHERE "kind" = 'MERGED';

ALTER TYPE "PlaceEventKind" RENAME TO "PlaceEventKind_old";
CREATE TYPE "PlaceEventKind" AS ENUM ('CREATED', 'UPDATED', 'STATUS_CHANGED');
ALTER TABLE "PlaceEvent" ALTER COLUMN "kind" TYPE "PlaceEventKind" USING "kind"::text::"PlaceEventKind";
DROP TYPE "PlaceEventKind_old";
