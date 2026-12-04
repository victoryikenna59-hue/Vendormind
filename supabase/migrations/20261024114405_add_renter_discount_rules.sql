/*
# Add discount rules columns to renters table

1. Changes to `renters` table
- `max_discount_percent` (integer, default 10) — the maximum discount % this store's AI agent can offer during negotiation. Overrides the global system setting per-store.
- `promo_code` (text, nullable) — an optional promo code the store owner can set (e.g. "STUDENT10").
- `promo_discount_percent` (integer, default 0) — the discount % applied when a customer uses the promo code.
- `min_order_value` (integer, default 0) — minimum order value (in naira) required before a discount can be applied.
- `bulk_discount_threshold` (integer, default 0) — quantity threshold that triggers the bulk discount.
- `bulk_discount_percent` (integer, default 0) — discount % applied when a customer buys at or above the bulk threshold.
- `student_discount_percent` (integer, default 0) — optional student discount %.

2. Security
- No new tables. Existing RLS policies on `renters` remain in effect.
- New columns are covered by existing grants (all columns of `renters` are already accessible to `anon` and `authenticated`).
- No data is lost — all additions are nullable or have safe defaults, added with IF NOT EXISTS.
*/

ALTER TABLE renters ADD COLUMN IF NOT EXISTS max_discount_percent integer NOT NULL DEFAULT 10;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS promo_code text;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS promo_discount_percent integer NOT NULL DEFAULT 0;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS min_order_value integer NOT NULL DEFAULT 0;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS bulk_discount_threshold integer NOT NULL DEFAULT 0;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS bulk_discount_percent integer NOT NULL DEFAULT 0;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS student_discount_percent integer NOT NULL DEFAULT 0;
