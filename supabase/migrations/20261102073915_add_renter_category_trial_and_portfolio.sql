/*
# Add business category, free trial end date, and service portfolio for renters

Plain English: store admins now choose a business category (for example Gadget Store,
Computer Repair, Barber, Mechanic). New admins can start with a 5-day free trial, which is
tracked by a trial end date. Service providers can showcase past work in a portfolio.

## Modified Tables
### renters
- business_category (text, default 'Gadget Store') - the category the store admin picked.
- trial_ends_at (timestamptz, nullable) - when a free trial ends. Null when no trial was used.

## New Tables
### renter_portfolio_items
- id (uuid, primary key)
- renter_id (uuid, references renters, cascades on delete)
- title (text, required) - name of the job or skill, e.g. "iPhone screen replacement"
- description (text) - details of the work
- image (text) - optional photo URL
- created_at (timestamptz)

## Security
- RLS enabled on renter_portfolio_items.
- Grants: SELECT, INSERT, UPDATE, DELETE to anon and authenticated. The renter dashboard
  uses the same app-level access model as the other renter tables (renters log in with a
  store name and password in the app, not with Supabase Auth), so policies match existing tables.

## Notes
1. Existing renters receive the default category and no trial. Nothing is dropped or renamed.
2. All statements are idempotent and can be safely re-run.
*/

ALTER TABLE renters ADD COLUMN IF NOT EXISTS business_category text NOT NULL DEFAULT 'Gadget Store';
ALTER TABLE renters ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz;

CREATE TABLE IF NOT EXISTS renter_portfolio_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  renter_id uuid NOT NULL REFERENCES renters(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE renter_portfolio_items ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON renter_portfolio_items TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_portfolio" ON renter_portfolio_items;
CREATE POLICY "anon_select_portfolio" ON renter_portfolio_items FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_portfolio" ON renter_portfolio_items;
CREATE POLICY "anon_insert_portfolio" ON renter_portfolio_items FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_portfolio" ON renter_portfolio_items;
CREATE POLICY "anon_update_portfolio" ON renter_portfolio_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_portfolio" ON renter_portfolio_items;
CREATE POLICY "anon_delete_portfolio" ON renter_portfolio_items FOR DELETE TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_renter_portfolio_renter ON renter_portfolio_items(renter_id);
