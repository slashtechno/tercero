-- Hand-written: replaces per-community roles with one global role, keeping existing people's access.
-- globalRole ADMIN → ADMIN; community ADMIN/MODERATOR → MODERATOR (content in every community);
-- every membership becomes a follow.

CREATE TYPE "Role" AS ENUM ('MEMBER', 'MODERATOR', 'ADMIN');
ALTER TABLE "User" ADD COLUMN "role" "Role" NOT NULL DEFAULT 'MEMBER';
UPDATE "User" SET "role" = 'ADMIN' WHERE "globalRole" = 'ADMIN';
UPDATE "User" SET "role" = 'MODERATOR'
WHERE "role" = 'MEMBER'
  AND "id" IN (SELECT "userId" FROM "CommunityMembership" WHERE "role" IN ('MODERATOR', 'ADMIN'));

CREATE TABLE "CommunityFollow" (
    "userId" TEXT NOT NULL,
    "communityId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityFollow_pkey" PRIMARY KEY ("userId","communityId")
);
CREATE INDEX "CommunityFollow_communityId_idx" ON "CommunityFollow"("communityId");
ALTER TABLE "CommunityFollow" ADD CONSTRAINT "CommunityFollow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityFollow" ADD CONSTRAINT "CommunityFollow_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE CASCADE ON UPDATE CASCADE;
INSERT INTO "CommunityFollow" ("userId", "communityId", "createdAt")
SELECT "userId", "communityId", "createdAt" FROM "CommunityMembership";

DROP TABLE "CommunityMembership";
ALTER TABLE "User" DROP COLUMN "globalRole";
DROP TYPE "GlobalRole";
DROP TYPE "CommunityRole";
