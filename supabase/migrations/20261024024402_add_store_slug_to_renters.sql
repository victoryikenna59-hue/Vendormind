/*
# Add store_slug column to renters

1. Changes
- Add `store_slug` (text, unique) to `renters` table — a URL-safe slug derived from the store name, used for per-renter storefront routes like `/#/store/techhub-nigeria`.
- Backfill existing rows: generate a slug from `store_name` by lowercasing, replacing spaces and non-alphanumeric characters with hyphens, and trimming leading/trailing hyphens.
- Add a unique index on `store_slug` so no two stores can share the same public URL.
2. Security
- No policy changes. Existing RLS policies on `renters` remain in effect.
- The `store_slug` column is readable by the same roles that already read `renters`.
*/

ALTER TABLE renters ADD COLUMN IF NOT EXISTS store_slug text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE indexname = 'renters_store_slug_key'
  ) THEN
    UPDATE renters
    SET store_slug = LOWER(
      REGEXP_REPLACE(
        TRIM(
          REGEXP_REPLACE(store_name, '[^a-zA-Z0-9]+', '-', 'g')
        ),
        '-', '', 'g'
      )
    )
    WHERE store_slug IS NULL AND store_name IS NOT NULL;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS renters_store_slug_key ON renters (store_slug) WHERE store_slug IS NOT NULL;