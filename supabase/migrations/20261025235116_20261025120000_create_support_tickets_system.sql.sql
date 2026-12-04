/*
# Customer Support & Escalation System

1. Purpose
   Adds a complete customer support ticketing system so shoppers can report issues
   directly from any storefront. Tickets are scoped to the specific store (renter)
   they were submitted from, and the developer console sees ALL tickets across the
   platform. A Supabase Edge Function (deployed separately) sends an email alert to
   both the store admin and the developer whenever a ticket is created.

2. New Tables
   - `support_tickets`
     - `id` (uuid, primary key)
     - `renter_id` (uuid, references renters.id) — the store this ticket belongs to
     - `store_name` (text) — denormalized snapshot of the store name at submission time
     - `customer_name` (text) — name of the customer submitting the issue
     - `customer_contact` (text) — email or phone number the customer provided
     - `issue_category` (text) — one of: Payment Problem, Product Inquiry, Order Status, Delivery Issue, Other
     - `message` (text) — the customer's issue description
     - `status` (text) — `open`, `in_progress`, `resolved`, default `open`
     - `admin_reply` (text, nullable) — reply message from store admin / developer
     - `replied_at` (timestamptz, nullable) — when the reply was sent
     - `created_at` (timestamptz, default now())
     - `updated_at` (timestamptz, default now())

3. Security
   - Enable RLS on `support_tickets`.
   - This is a no-auth storefront app (customers submit without signing in), so
     the frontend uses the anon key. Policies therefore target `anon, authenticated`.
   - INSERT is open to anon/authenticated so any visitor can submit a ticket (WITH CHECK true).
   - SELECT/UPDATE are also open to anon/authenticated so the renter admin and developer
     dashboards (which also run on the anon key in this app) can read and manage tickets.
     The app enforces scoping in the UI by filtering on renter_id.
   - DELETE is not granted (tickets are never hard-deleted from the UI; they are marked resolved).
   - Grants: SELECT, INSERT, UPDATE to anon, authenticated.

4. Important Notes
   - The `renter_id` column lets the Renter Admin dashboard filter tickets to only
     their own store, while the Developer Console can view all tickets.
   - `store_name` is denormalized so the email notification and ticket list always
     show a readable store name even if the renter row changes later.
   - No user_id / auth.users dependency — consistent with the rest of this no-auth app.
*/

CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  renter_id uuid REFERENCES renters(id) ON DELETE CASCADE,
  store_name text NOT NULL,
  customer_name text NOT NULL,
  customer_contact text NOT NULL,
  issue_category text NOT NULL DEFAULT 'Other',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  admin_reply text,
  replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON support_tickets TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_support_tickets" ON support_tickets;
CREATE POLICY "anon_select_support_tickets" ON support_tickets FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_support_tickets" ON support_tickets;
CREATE POLICY "anon_insert_support_tickets" ON support_tickets FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_support_tickets" ON support_tickets;
CREATE POLICY "anon_update_support_tickets" ON support_tickets FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_support_tickets_renter_id ON support_tickets(renter_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at ON support_tickets(created_at DESC);
