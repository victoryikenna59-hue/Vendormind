/*
# VendorMind AI — Admin Dashboard Tables

Creates three tables to support the admin dashboard:

1. `chat_logs` — stores each customer conversation message so the admin can review
   full chat histories. Each row is one message (user or agent).
2. `sales` — stores each closed deal (when a payment button is generated), including
   the product, original price, discount %, and final agreed price.
3. `system_settings` — a single-row table holding configurable system rules such as
   the maximum discount percentage and the agent active toggle.

This is a single-tenant app (no user sign-in for the storefront). The admin password
is checked client-side against `system_settings`; the admin panel is protected by
a login gate. All tables allow `anon` + `authenticated` access since the storefront
has no Supabase auth — the anon-key client reads/writes directly.

## Tables

### chat_logs
- `id` (uuid, PK)
- `session_id` (text) — groups messages from one chat session
- `role` (text) — 'user' or 'agent'
- `message` (text) — the message content
- `product_name` (text, nullable) — product mentioned if any
- `final_price` (integer, nullable) — agreed price if a deal was struck
- `original_price` (integer, nullable) — list price for reference
- `discount_percent` (integer, nullable) — discount applied
- `created_at` (timestamptz)

### sales
- `id` (uuid, PK)
- `session_id` (text) — links to the chat session
- `product_name` (text)
- `original_price` (integer)
- `discount_percent` (integer)
- `final_price` (integer)
- `created_at` (timestamptz)

### system_settings
- `id` (integer, PK, always 1)
- `max_discount_percent` (integer, default 10)
- `agent_active` (boolean, default true)
- `admin_password` (text, default 'admin123')
- `updated_at` (timestamptz)

## Security
- RLS enabled on all three tables.
- Grants: SELECT, INSERT, UPDATE on all tables to `anon, authenticated`.
- Policies: allow all CRUD for `anon, authenticated` (single-tenant, intentionally shared data).
*/

-- chat_logs
CREATE TABLE IF NOT EXISTS chat_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('user', 'agent')),
  message text NOT NULL,
  product_name text,
  final_price integer,
  original_price integer,
  discount_percent integer,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE chat_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON chat_logs TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_chat_logs" ON chat_logs;
CREATE POLICY "anon_select_chat_logs" ON chat_logs FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_chat_logs" ON chat_logs;
CREATE POLICY "anon_insert_chat_logs" ON chat_logs FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_chat_logs" ON chat_logs;
CREATE POLICY "anon_update_chat_logs" ON chat_logs FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_chat_logs" ON chat_logs;
CREATE POLICY "anon_delete_chat_logs" ON chat_logs FOR DELETE
  TO anon, authenticated USING (true);

-- sales
CREATE TABLE IF NOT EXISTS sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  product_name text NOT NULL,
  original_price integer NOT NULL,
  discount_percent integer NOT NULL DEFAULT 0,
  final_price integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON sales TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_sales" ON sales;
CREATE POLICY "anon_select_sales" ON sales FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_sales" ON sales;
CREATE POLICY "anon_insert_sales" ON sales FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_sales" ON sales;
CREATE POLICY "anon_update_sales" ON sales FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_sales" ON sales;
CREATE POLICY "anon_delete_sales" ON sales FOR DELETE
  TO anon, authenticated USING (true);

-- system_settings (single-row table)
CREATE TABLE IF NOT EXISTS system_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  max_discount_percent integer NOT NULL DEFAULT 10,
  agent_active boolean NOT NULL DEFAULT true,
  admin_password text NOT NULL DEFAULT 'admin123',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON system_settings TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_settings" ON system_settings;
CREATE POLICY "anon_select_settings" ON system_settings FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_settings" ON system_settings;
CREATE POLICY "anon_insert_settings" ON system_settings FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_settings" ON system_settings;
CREATE POLICY "anon_update_settings" ON system_settings FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Ensure the single row exists
INSERT INTO system_settings (id) VALUES (1)
  ON CONFLICT (id) DO NOTHING;

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_chat_logs_session ON chat_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_logs_created ON chat_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_created ON sales(created_at DESC);
