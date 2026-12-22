-- What was applied when a moderator corrected a suggestion before approving it. Null: applied as sent.
ALTER TABLE "Suggestion" ADD COLUMN "appliedPayload" JSONB;

-- Everything known about a place becomes a fact (true or false) or the note of a topic: see registries/fact-defs.ts.
-- Yes/no answers keep their key. A choice becomes the facts it stood for ("moderate" noise is not quiet and not lively).
-- What has no fact goes into the note as words.
CREATE FUNCTION pg_temp.note(VARIADIC parts TEXT[]) RETURNS TEXT LANGUAGE sql AS $$
  SELECT nullif(left(upper(left(t, 1)) || substr(t, 2), 200), '') FROM (SELECT array_to_string(parts, ', ') AS t) s
$$;

CREATE FUNCTION pg_temp.to_facts(a JSONB) RETURNS JSONB LANGUAGE sql AS $$
  SELECT jsonb_strip_nulls(jsonb_build_object(
    'free', a ->> 'price' = 'free',
    'purchase', a -> 'purchaseRequired',
    'priceLow', a ->> 'price' = 'low',
    'priceModerate', a ->> 'price' = 'moderate',
    'priceHigh', a ->> 'price' = 'high',
    'localOwned', a -> 'localOwned',
    'wifi', a -> 'wifi',
    'outlets', a -> 'outlets',
    'work', left(a ->> 'wifiPassword', 200),
    'restroom', a -> 'restroom',
    'restroomSeveral', a ->> 'restroomCount' = 'several',
    'restroomNeutral', a -> 'restroomNeutral',
    'restroomClean', CASE a ->> 'restroomClean' WHEN 'good' THEN true WHEN 'poor' THEN false END,
    'restrooms', pg_temp.note(CASE WHEN a ->> 'restroomClean' = 'ok' THEN 'fairly clean' END),
    'drinks', CASE a ->> 'food' WHEN 'drinks' THEN true WHEN 'none' THEN false END,
    'snacks', CASE a ->> 'food' WHEN 'snacks' THEN true WHEN 'none' THEN false END,
    'meals', CASE a ->> 'food' WHEN 'meals' THEN true WHEN 'none' THEN false END
  ) || jsonb_build_object(
    'stepFree', a -> 'stepFree',
    'ramp', a -> 'ramp',
    'transit', a -> 'transit',
    'bikeParking', a -> 'bikeParking',
    'streetParking', CASE a ->> 'parking' WHEN 'street' THEN true WHEN 'none' THEN false END,
    'parkingLot', CASE a ->> 'parking' WHEN 'lot' THEN true WHEN 'none' THEN false END,
    'parkingEasy', a ->> 'parkingEasy' = 'yes',
    'arriving', pg_temp.note('parking limit: ' || (a ->> 'parkingLimit'),
      CASE a ->> 'parkingEnforced' WHEN 'true' THEN 'limit is enforced' WHEN 'false' THEN 'limit is not enforced' END),
    'indoor', a ->> 'setting' IN ('indoor', 'both'),
    'outdoor', a ->> 'setting' IN ('outdoor', 'both'),
    'quiet', a ->> 'noise' = 'quiet',
    'lively', a ->> 'noise' = 'lively',
    'seating', a ->> 'seating' <> 'none',
    'seatingPlenty', a ->> 'seating' = 'plenty',
    'dim', a ->> 'lighting' = 'dim',
    'bright', a ->> 'lighting' = 'bright',
    'naturalLight', a -> 'naturalLight',
    'liveMusic', a -> 'liveMusic',
    'familyFriendly', a -> 'familyFriendly',
    'revisit', CASE a ->> 'revisit' WHEN 'often' THEN true WHEN 'once' THEN false END,
    'seasonal', CASE WHEN a ->> 'revisit' = 'seasonal' THEN true END
  ))
$$;

-- A change must say which price levels no longer hold. A place only needs the one it has.
UPDATE "Place" SET "attributes" = (
  SELECT coalesce(jsonb_object_agg(key, value), '{}') FROM jsonb_each(pg_temp.to_facts("attributes"))
  WHERE NOT (key IN ('priceLow', 'priceModerate', 'priceHigh') AND value = 'false')
);

UPDATE "Suggestion" SET "payload" = jsonb_set("payload", '{attributes}', pg_temp.to_facts("payload" -> 'attributes'))
WHERE jsonb_typeof("payload" -> 'attributes') = 'object';

UPDATE "PlaceEvent" SET "detail" = jsonb_set("detail", '{before,attributes}', pg_temp.to_facts("detail" #> '{before,attributes}'))
WHERE jsonb_typeof("detail" #> '{before,attributes}') = 'object';

UPDATE "PlaceEvent" SET "detail" = jsonb_set("detail", '{after,attributes}', pg_temp.to_facts("detail" #> '{after,attributes}'))
WHERE jsonb_typeof("detail" #> '{after,attributes}') = 'object';
