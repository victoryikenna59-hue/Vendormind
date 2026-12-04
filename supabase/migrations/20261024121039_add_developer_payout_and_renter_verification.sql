/*
# Add developer payout settings + renter payment verification

1. New Table: `developer_payout_settings`
- Stores the developer's receiving bank account details globally.
- `id` (integer, primary key, default 1) — singleton row.
- `bank_name` (text, nullable) — developer's bank name.
- `account_number` (text, nullable) — developer's account number.
- `account_name` (text, nullable) — developer's account holder name.
- `updated_at` (timestamptz, default now()).

2. Changes to `renters` table
- `payment_reference` (text, nullable) — the transfer reference / proof the renter submits during checkout.
- `payment_method` (text, nullable) — "bank_transfer" (the method used to pay the developer).
- `verification_status` (text, default 'pending_verification') — tracks the renter's approval state. Values: 'pending_verification', 'active', 'rejected'.

3. Security
- `developer_payout_settings` has RLS enabled, CRUD granted to anon + authenticated (no-auth app reads via anon key).
- New renter columns are covered by existing grants.
- No data is lost — all additions are nullable or have safe defaults.
*/

CREATE TABLE IF NOT EXISTS developer_payout_settings (
  id integer PRIMARY KEY DEFAULT 1,
  bank_name text,
  account_number text,
  account_name text,
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT singleton_row CHECK (id = 1)
);

ALTER TABLE developer_payout_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON developer_payout_settings TO anon, authenticated;

DROP POLICY IF EXISTS "anon_read_payout" ON developer_payout_settings;
CREATE POLICY "anon_read_payout" ON developer_payout_settings FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_payout" ON developer_payout_settings;
CREATE POLICY "anon_insert_payout" ON developer_payout_settings FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_payout" ON developer_payout_settings;
CREATE POLICY "anon_update_payout" ON developer_payout_settings FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_payout" ON developer_payout_settings;
CREATE POLICY "anon_delete_payout" ON developer_payout_settings FOR DELETE
  TO anon, authenticated USING (true);

ALTER TABLE renters ADD COLUMN IF NOT EXISTS payment_reference text;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS payment_method text;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS verification_status text DEFAULT 'pending_verification';

INSERT INTO developer_payout_settings (id, bank_name, account_number, account_name)
VALUES (1, NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;
