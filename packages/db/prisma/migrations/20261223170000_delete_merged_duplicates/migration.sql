-- Deleting a place also deletes the duplicates merged into it. They used to stay behind as archived places.
ALTER TABLE "Place" DROP CONSTRAINT "Place_mergedIntoId_fkey";
ALTER TABLE "Place" ADD CONSTRAINT "Place_mergedIntoId_fkey" FOREIGN KEY ("mergedIntoId") REFERENCES "Place"("id") ON DELETE CASCADE ON UPDATE CASCADE;
