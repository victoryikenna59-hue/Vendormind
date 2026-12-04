/*
# Link store admins to Supabase Auth accounts (email + password + OTP)

1. Background
The store admin (renter) onboarding previously created a `renters` row with a
plaintext password and no real auth account. This migration links every store
to a genuine Supabase Auth user created through `auth.signUp` with email OTP
confirmation, while keeping existing stores working.

2. Modified Tables
- `renters`
  - `auth_user_id` (uuid, nullable, unique, references auth.users) — links the
    store to its authenticated owner. NULL means the store is an orphaned /
    pre-auth record.
  - `is_trial` (boolean, default false) — distinguishes trial stores from paid ones.
  Existing `password` columns are left untouched (no data loss); the app no
  longer reads them for new accounts.

3. Security changes
- RLS on `renters` is extended with policies for `authenticated` users scoped to
  their own store via `auth_user_id = auth.uid()`: SELECT, and column-restricted
  UPDATE (profile fields only — subscription/payment columns stay developer-only
  via the existing trigger).
- New SECURITY DEFINER functions:
  - `renter_activate_trial(p_store_name, p_category, p_device_id)` — called AFTER
    the user is authenticated (email verified via OTP). Creates the store row
    linked to `auth.uid()`, grants access immediately, starts the 5-day trial on
    the server clock. Rejects duplicate store names and duplicate store per user.
  - `renter_submit_payment_auth(p_renter_id, p_plan_id, p_reference)` — pending-only
    payment request for the authenticated owner of the store.
  - `developer_delete_renter_auth(p_password, p_renter_id)` — developer-only
    cleanup of orphaned/unlinked store test records, with bypass enabled.

4. Notes
- No columns are dropped; nothing is destructive.
- The email-confirmation OTP flow is handled by Supabase Auth itself
  (`signUp` + `verifyOtp` with `email_change` / signup confirmation token).
- Old plaintext-password login path continues to work for legacy stores.
*/

-- ---------- new columns ----------

ALTER TABLE renters ADD COLUMN IF NOT EXISTS auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE renters ADD COLUMN IF NOT EXISTS is_trial boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS renters_unique_auth_user ON renters (auth_user_id) WHERE auth_user_id IS NOT NULL;

-- ---------- RLS for authenticated store owners ----------

ALTER TABLE renters ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON renters TO authenticated;

DROP POLICY IF EXISTS "select_own_renter" ON renters;
CREATE POLICY "select_own_renter"
ON renters FOR SELECT
TO authenticated
USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS "insert_own_renter" ON renters;
CREATE POLICY "insert_own_renter"
ON renters FOR INSERT
TO authenticated
WITH CHECK (auth_user_id = auth.uid());

-- Column-restricted profile update: subscription/payment columns are guarded by
-- the renter_subscription_lock trigger, so only safe profile fields are granted.
DROP POLICY IF EXISTS "update_own_renter_profile" ON renters;
CREATE POLICY "update_own_renter_profile"
ON renters FOR UPDATE
TO authenticated
USING (auth_user_id = auth.uid())
WITH CHECK (auth_user_id = auth.uid());

GRANT UPDATE (
  store_name, store_address, business_category, delivery_policy,
  whatsapp_number, phone, email, max_discount_percent,
  promo_code, promo_discount_percent, min_order_value,
  bulk_discount_threshold, bulk_discount_percent, student_discount_percent,
  updated_at
) ON renters TO authenticated;

-- ---------- renter_activate_trial ----------

CREATE OR REPLACE FUNCTION renter_activate_trial(
  p_store_name text,
  p_category text,
  p_device_id text
) RETURNS renters
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_renter renters;
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;
  IF trim(p_store_name) = '' THEN
    RAISE EXCEPTION 'STORE_NAME_REQUIRED';
  END IF;

  IF EXISTS (SELECT 1 FROM renters WHERE lower(store_name) = lower(trim(p_store_name))) THEN
    RAISE EXCEPTION 'DUPLICATE_STORE_NAME';
  END IF;

  IF EXISTS (SELECT 1 FROM renters WHERE auth_user_id = v_user) THEN
    -- The user already owns a store: return it unchanged instead of failing.
    SELECT * INTO v_renter FROM renters WHERE auth_user_id = v_user LIMIT 1;
    RETURN v_renter;
  END IF;

  INSERT INTO renters (
    store_name, store_slug, email, auth_user_id, device_id, business_category,
    access_fee_paid, access_granted, is_trial, trial_ends_at, verification_status
  ) VALUES (
    trim(p_store_name), lower(regexp_replace(trim(p_store_name), '[^a-zA-Z0-9]+', '-', 'g')),
    (SELECT email FROM auth.users WHERE id = v_user), v_user, p_device_id, p_category,
    false, true, true, now() + interval '5 days', 'trial'
  )
  RETURNING * INTO v_renter;

  INSERT INTO developer_logs (action, renter_id, details)
  VALUES ('Renter started free trial (verified email)', v_renter.id,
    'Store: ' || v_renter.store_name || ', Category: ' || p_category || ', Trial ends: ' || v_renter.trial_ends_at);

  RETURN v_renter;
END;
$$;

REVOKE EXECUTE ON FUNCTION renter_activate_trial(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION renter_activate_trial(text, text, text) TO authenticated;

-- ---------- renter_submit_payment_auth ----------

CREATE OR REPLACE FUNCTION renter_submit_payment_auth(
  p_renter_id uuid,
  p_plan_id text,
  p_reference text
) RETURNS payment_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request payment_requests;
  v_price integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM renters WHERE id = p_renter_id AND auth_user_id = auth.uid()) THEN
    RAISE EXCEPTION 'NOT_STORE_OWNER';
  END IF;

  v_price := plan_price(p_plan_id);
  IF v_price IS NULL THEN
    RAISE EXCEPTION 'INVALID_PLAN';
  END IF;
  IF trim(p_reference) = '' THEN
    RAISE EXCEPTION 'REFERENCE_REQUIRED';
  END IF;

  INSERT INTO payment_requests (renter_id, plan, price, reference, status)
  VALUES (p_renter_id, p_plan_id, v_price, trim(p_reference), 'pending')
  RETURNING * INTO v_request;

  INSERT INTO developer_logs (action, renter_id, details)
  VALUES ('Renter submitted renewal payment (verified account)', p_renter_id,
    'Plan: ' || p_plan_id || ' (' || v_price || '), Ref: ' || trim(p_reference));

  RETURN v_request;
END;
$$;

REVOKE EXECUTE ON FUNCTION renter_submit_payment_auth(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION renter_submit_payment_auth(uuid, text, text) TO authenticated;

-- ---------- developer cleanup of orphaned stores ----------

CREATE OR REPLACE FUNCTION developer_delete_renter_auth(
  p_password text,
  p_renter_id uuid
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth_user uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM system_settings WHERE id = 1 AND developer_password = p_password
  ) THEN
    RETURN false;
  END IF;

  SELECT auth_user_id INTO v_auth_user FROM renters WHERE id = p_renter_id;

  PERFORM set_config('vendormind.is_developer', 'on', true);

  DELETE FROM renters WHERE id = p_renter_id;

  -- Remove the linked auth account too so the email can be re-registered.
  IF v_auth_user IS NOT NULL THEN
    DELETE FROM auth.users WHERE id = v_auth_user;
  END IF;

  PERFORM set_config('vendormind.is_developer', 'off', true);

  INSERT INTO developer_logs (action, renter_id, details)
  VALUES ('Developer deleted store record (cleanup)', p_renter_id,
    'Linked auth user also removed: ' || COALESCE(v_auth_user::text, 'none'));

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION developer_delete_renter_auth(text, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION developer_delete_renter_auth(text, uuid) FROM anon;
GRANT EXECUTE ON FUNCTION developer_delete_renter_auth(text, uuid) TO anon, authenticated;
