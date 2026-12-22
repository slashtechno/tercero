-- A city without places could not be deleted while any old suggestion referred to it. Core still refuses while one waits.
ALTER TABLE "Suggestion" DROP CONSTRAINT "Suggestion_communityId_fkey";
ALTER TABLE "Suggestion" ADD CONSTRAINT "Suggestion_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE CASCADE ON UPDATE CASCADE;
