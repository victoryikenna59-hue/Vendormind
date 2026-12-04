/*
# Add account_name to renter_payment_settings

1. Changes to `renter_payment_settings` table
- `account_name` (text, nullable) — the account holder name for bank transfer payments.
2. Security
- No new tables. Existing RLS policies and grants remain in effect.
- No data lost — nullable column added with IF NOT EXISTS.
*/

ALTER TABLE renter_payment_settings ADD COLUMN IF NOT EXISTS account_name text;
