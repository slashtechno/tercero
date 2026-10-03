-- Hand-edited: replaces the function from 20260930000000 so every accent folds, not just a fixed list of Latin letters.
-- NFD splits "ế" into "e" plus combining marks, which the regex removes; the translate() covers the few letters that
-- do not decompose. normalize() needs a UTF8 database (Postgres 13+; Neon and the Docker image are UTF8).
CREATE OR REPLACE FUNCTION fold_accents(t text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$ SELECT translate(regexp_replace(normalize(lower(t), NFD), '[̀-ͯ]', '', 'g'), 'łøđı', 'lodi') $$;

-- "searchVector" is generated and stored, so it still holds the old function's output: touch every row to recompute it.
UPDATE "Place" SET "name" = "name";
