/*
# Restrict customer_profiles grants to read-only for signed-in customers

1. Modified Tables
- `customer_profiles`: removed all table privileges from the `anon` role and removed INSERT, UPDATE, DELETE from the `authenticated` role.

2. Security
- Profiles are written only by the auth signup trigger (SECURITY DEFINER), so the browser never needs write access.
- Signed-in customers keep SELECT, restricted by the existing own-profile policy.

3. Notes
- No data is changed or removed.
*/

REVOKE ALL ON customer_profiles FROM anon;
REVOKE INSERT, UPDATE, DELETE ON customer_profiles FROM authenticated;
GRANT SELECT ON customer_profiles TO authenticated;
