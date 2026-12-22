-- Written on every upload and sign-up, and never read.
ALTER TABLE "PlaceImage" DROP COLUMN "contentType", DROP COLUMN "bytes";
ALTER TABLE "User" DROP COLUMN "avatarUrl";
