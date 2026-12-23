-- Notes from AI apps now put the quote and its address on their own lines. Give the notes sent before the same shape.
UPDATE "Suggestion"
SET "note" = regexp_replace("note", '^Sent with an AI app\. "(.*)" (https?://\S+)$', E'Sent with an AI app.\n\n> \\1\n\n\\2')
WHERE "note" LIKE 'Sent with an AI app. "%';
