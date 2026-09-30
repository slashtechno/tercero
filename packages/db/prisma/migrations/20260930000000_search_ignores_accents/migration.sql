-- Hand-edited: Prisma cannot express functions or generated columns.
-- Search folds accents on both sides ("cafe" finds "Café") with a built-in-only function, so no extension is needed.
CREATE FUNCTION fold_accents(t text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$ SELECT translate(lower(t), 'àáâãäåāăąçćčďđèéêëēěęğìíîïīįıłñńňòóôõöøōőřśšşťùúûüūůűųýÿźżž', 'aaaaaaaaacccddeeeeeeegiiiiiiilnnnoooooooorssstuuuuuuuuyyzzz') $$;

DROP INDEX "Place_searchVector_idx";
ALTER TABLE "Place" DROP COLUMN "searchVector";
ALTER TABLE "Place" ADD COLUMN "searchVector" tsvector GENERATED ALWAYS AS (
  setweight(to_tsvector('simple', fold_accents(coalesce("name", ''))), 'A') ||
  setweight(to_tsvector('simple', fold_accents(coalesce("description", ''))), 'B') ||
  setweight(to_tsvector('simple', fold_accents(coalesce("address", ''))), 'C')
) STORED;
CREATE INDEX "Place_searchVector_idx" ON "Place" USING GIN ("searchVector");
