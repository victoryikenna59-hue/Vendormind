/*
# VendorMind AI — Subscription Plans & Unique Credential Validation

Adds subscription billing columns to the renters table and a unique constraint
on store_name to prevent duplicate business names. Also adds a unique constraint
on password to prevent duplicate passwords across renters.

## Changes to `renters`
- subscription_plan (text) — 'weekly' | 'monthly' | 'yearly'
- subscription_price (numeric) — amount paid in USD
- subscription_start (timestamptz) — when subscription started
- subscription_end (timestamptz) — when subscription expires

## Constraints
- UNIQUE on store_name (case-insensitive via lower index)
- UNIQUE on password (excluding NULLs — only applies to renters who have set a password)
*/

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'renters' AND column_name = 'subscription_plan') THEN
    ALTER TABLE renters ADD COLUMN subscription_plan text;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'renters' AND column_name = 'subscription_price') THEN
    ALTER TABLE renters ADD COLUMN subscription_price numeric DEFAULT 0;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'renters' AND column_name = 'subscription_start') THEN
    ALTER TABLE renters ADD COLUMN subscription_start timestamptz;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'renters' AND column_name = 'subscription_end') THEN
    ALTER TABLE renters ADD COLUMN subscription_end timestamptz;
  END IF;
END $$;

-- Unique constraint on store_name (case-insensitive)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_renters_store_name_unique') THEN
    CREATE UNIQUE INDEX idx_renters_store_name_unique ON renters (LOWER(store_name));
  END IF;
END $$;

-- Unique constraint on password (excluding NULLs)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_renters_password_unique') THEN
    CREATE UNIQUE INDEX idx_renters_password_unique ON renters (password) WHERE password IS NOT NULL;
  END IF;
END $$;
