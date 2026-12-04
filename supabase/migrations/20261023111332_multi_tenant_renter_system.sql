/*
# VendorMind AI — Multi-Tenant Renter System & Developer Super-Admin

Creates tables for multi-tenant renter management, product management, payment
gateway configuration, social media links, developer activity logs, and adds
the developer master password to system_settings.

## New Tables

### renters
- id (uuid, PK)
- store_name (text) — display name of the renter's store
- email (text, unique) — renter contact email
- password (text) — renter's unique admin password (set after paywall)
- access_granted (boolean, default false) — developer must approve
- access_fee_paid (boolean, default false) — paywall payment status
- device_id (text) — unique device fingerprint for access control
- created_at, updated_at (timestamptz)

### renter_products
- id (uuid, PK)
- renter_id (uuid, FK to renters)
- name (text)
- price (integer) — in Naira
- category (text)
- image (text) — URL
- description (text)
- specs (text[]) — array of spec strings
- stock (integer, default 1)
- active (boolean, default true) — soft toggle
- created_at, updated_at (timestamptz)

### renter_payment_settings
- id (uuid, PK)
- renter_id (uuid, FK to renters, unique)
- payment_method (text) — 'paystack' | 'flutterwave' | 'bank_transfer'
- payment_email (text, nullable) — for paystack/flutterwave
- bank_name (text, nullable)
- account_number (text, nullable) — stored for backend use, not exposed on frontend
- is_configured (boolean, default false)
- created_at, updated_at (timestamptz)

### renter_social_links
- id (uuid, PK)
- renter_id (uuid, FK to renters)
- platform (text) — 'facebook' | 'instagram' | 'twitter' | 'tiktok' | 'whatsapp' | 'youtube'
- url (text)
- created_at (timestamptz)

### developer_logs
- id (uuid, PK)
- action (text) — description of developer action
- renter_id (uuid, nullable, FK to renters)
- details (text, nullable)
- created_at (timestamptz)

## Modified Tables
### system_settings
- Added column: developer_password (text, default 'Ikenna-Tech#@2026project')

## Security
- RLS enabled on all new tables.
- Grants: full CRUD to anon + authenticated (single-tenant storefront, admin auth is app-level).
- All policies allow anon + authenticated (the app manages auth in the frontend).
*/

-- renters
CREATE TABLE IF NOT EXISTS renters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name text NOT NULL,
  email text UNIQUE,
  password text,
  access_granted boolean NOT NULL DEFAULT false,
  access_fee_paid boolean NOT NULL DEFAULT false,
  device_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE renters ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON renters TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_renters" ON renters;
CREATE POLICY "anon_select_renters" ON renters FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_renters" ON renters;
CREATE POLICY "anon_insert_renters" ON renters FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_renters" ON renters;
CREATE POLICY "anon_update_renters" ON renters FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_renters" ON renters;
CREATE POLICY "anon_delete_renters" ON renters FOR DELETE TO anon, authenticated USING (true);

-- renter_products
CREATE TABLE IF NOT EXISTS renter_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  renter_id uuid REFERENCES renters(id) ON DELETE CASCADE,
  name text NOT NULL,
  price integer NOT NULL,
  category text NOT NULL DEFAULT 'General',
  image text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  specs text[] NOT NULL DEFAULT '{}',
  stock integer NOT NULL DEFAULT 1,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE renter_products ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON renter_products TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_renter_products" ON renter_products;
CREATE POLICY "anon_select_renter_products" ON renter_products FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_renter_products" ON renter_products;
CREATE POLICY "anon_insert_renter_products" ON renter_products FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_renter_products" ON renter_products;
CREATE POLICY "anon_update_renter_products" ON renter_products FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_renter_products" ON renter_products;
CREATE POLICY "anon_delete_renter_products" ON renter_products FOR DELETE TO anon, authenticated USING (true);

-- renter_payment_settings
CREATE TABLE IF NOT EXISTS renter_payment_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  renter_id uuid UNIQUE REFERENCES renters(id) ON DELETE CASCADE,
  payment_method text NOT NULL DEFAULT 'paystack',
  payment_email text,
  bank_name text,
  account_number text,
  is_configured boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE renter_payment_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON renter_payment_settings TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_payment_settings" ON renter_payment_settings;
CREATE POLICY "anon_select_payment_settings" ON renter_payment_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_payment_settings" ON renter_payment_settings;
CREATE POLICY "anon_insert_payment_settings" ON renter_payment_settings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_payment_settings" ON renter_payment_settings;
CREATE POLICY "anon_update_payment_settings" ON renter_payment_settings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_payment_settings" ON renter_payment_settings;
CREATE POLICY "anon_delete_payment_settings" ON renter_payment_settings FOR DELETE TO anon, authenticated USING (true);

-- renter_social_links
CREATE TABLE IF NOT EXISTS renter_social_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  renter_id uuid REFERENCES renters(id) ON DELETE CASCADE,
  platform text NOT NULL,
  url text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE renter_social_links ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON renter_social_links TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_social_links" ON renter_social_links;
CREATE POLICY "anon_select_social_links" ON renter_social_links FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_social_links" ON renter_social_links;
CREATE POLICY "anon_insert_social_links" ON renter_social_links FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_social_links" ON renter_social_links;
CREATE POLICY "anon_update_social_links" ON renter_social_links FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_social_links" ON renter_social_links;
CREATE POLICY "anon_delete_social_links" ON renter_social_links FOR DELETE TO anon, authenticated USING (true);

-- developer_logs
CREATE TABLE IF NOT EXISTS developer_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  renter_id uuid REFERENCES renters(id) ON DELETE SET NULL,
  details text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE developer_logs ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON developer_logs TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_dev_logs" ON developer_logs;
CREATE POLICY "anon_select_dev_logs" ON developer_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_dev_logs" ON developer_logs;
CREATE POLICY "anon_insert_dev_logs" ON developer_logs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_dev_logs" ON developer_logs;
CREATE POLICY "anon_delete_dev_logs" ON developer_logs FOR DELETE TO anon, authenticated USING (true);

-- Add developer_password to system_settings
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'system_settings' AND column_name = 'developer_password') THEN
    ALTER TABLE system_settings ADD COLUMN developer_password text NOT NULL DEFAULT 'Ikenna-Tech#@2026project';
  END IF;
END $$;

GRANT UPDATE (developer_password) ON system_settings TO anon, authenticated;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_renter_products_renter ON renter_products(renter_id);
CREATE INDEX IF NOT EXISTS idx_renter_products_active ON renter_products(active);
CREATE INDEX IF NOT EXISTS idx_renter_social_renter ON renter_social_links(renter_id);
CREATE INDEX IF NOT EXISTS idx_developer_logs_created ON developer_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_renters_email ON renters(email);
