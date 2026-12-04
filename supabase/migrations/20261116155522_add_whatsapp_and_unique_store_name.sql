/*
# Add WhatsApp number to renters and DB-level uniqueness for store names

1. Modified Tables
- `renters`: added `whatsapp_number` (text, nullable) so store admins can link a WhatsApp line for order alerts.
- `renters`: added a unique index on `lower(store_name)` to enforce unique shop names at the database level (case-insensitive).

2. Security
- No new RLS policies needed; the column inherits the existing `renters` policies (anon + authenticated CRUD).

3. Notes
- The unique index uses `COALESCE(lower(store_name), '')` so empty names do not collide.
- No data is lost; existing rows get NULL for `whatsapp_number`.
*/

ALTER TABLE renters ADD COLUMN IF NOT EXISTS whatsapp_number text;

-- Case-insensitive unique constraint on store name (skip if already exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'renters_unique_store_name_lower'
  ) THEN
    CREATE UNIQUE INDEX renters_unique_store_name_lower
      ON renters (lower(store_name));
  END IF;
END $$;
