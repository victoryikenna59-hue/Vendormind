/*
# Add store profile and delivery address columns

1. Changes to `renters` table
- `store_address` (text, nullable) — physical store/shop address that the renter can set in their profile settings. Used by the AI agent to answer customer location questions.
- `phone` (text, nullable) — contact phone number for the store owner.
- `delivery_policy` (text, nullable) — free-text delivery/return policies the store owner wants to share with customers.

2. Changes to `sales` table
- `delivery_address` (text, nullable) — customer-provided shipping address captured during checkout, stored alongside the order so the store owner can see it in their sales dashboard.

3. Security
- No new tables. Existing RLS policies on `renters` and `sales` remain in effect.
- New columns are covered by existing column-level grants (all columns of both tables are already accessible to `anon` and `authenticated`).
- No data is lost — all additions are nullable columns added with IF NOT EXISTS.
*/

ALTER TABLE renters ADD COLUMN IF NOT EXISTS store_address text;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS delivery_policy text;

ALTER TABLE sales ADD COLUMN IF NOT EXISTS delivery_address text;