/*
# Extend renter_activate_trial to support paid plans after email verification

1. Purpose
The previous migration added `renter_activate_trial(store_name, category, device_id)`
for the 5-day free trial. Paid plans need the same authenticated activation path:
the verified store owner submits a bank-transfer reference and the store row is
created with the subscription fields copied from the server-side plan table.

2. Modified Functions
- `renter_activate_trial` gains two optional parameters:
  - `p_plan_id` (text, default NULL) — when provided, the store is created as a
    PAID subscription: `access_fee_paid = true`, `access_granted = false`
    (developer must verify the transfer), verification_status =
    'pending_verification', subscription dates computed server-side from
    `plan_duration_days` / `plan_price`.
  - `p_reference` (text, default NULL) — the bank transfer reference stored on
    the row.
  With no plan id the function behaves exactly as before (5-day trial,
  immediate access).

3. Security changes
- None new; the function stays SECURITY DEFINER restricted to `authenticated`
  and continues to enforce store-name uniqueness and one store per user.

4. Notes
- Non-destructive; no columns change.
*/

CREATE OR REPLACE FUNCTION renter_activate_trial(
  p_store_name text,
  p_category text,
  p_device_id text,
  p_plan_id text DEFAULT NULL,
  p_reference text DEFAULT NULL
) RETURNS renters
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_renter renters;
  v_user uuid := auth.uid();
  v_days integer;
  v_price integer;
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

  IF p_plan_id IS NOT NULL THEN
    v_days := plan_duration_days(p_plan_id);
    v_price := plan_price(p_plan_id);
    IF v_days IS NULL THEN
      RAISE EXCEPTION 'INVALID_PLAN';
    END IF;

    INSERT INTO renters (
      store_name, store_slug, email, auth_user_id, device_id, business_category,
      access_fee_paid, access_granted, is_trial, verification_status,
      subscription_plan, subscription_price, subscription_start, subscription_end,
      payment_reference, payment_method
    ) VALUES (
      trim(p_store_name), lower(regexp_replace(trim(p_store_name), '[^a-zA-Z0-9]+', '-', 'g')),
      (SELECT email FROM auth.users WHERE id = v_user), v_user, p_device_id, p_category,
      true, false, false, 'pending_verification',
      p_plan_id, v_price, now(), now() + (v_days || ' days')::interval,
      trim(p_reference), 'bank_transfer'
    )
    RETURNING * INTO v_renter;

    INSERT INTO developer_logs (action, renter_id, details)
    VALUES ('Renter registered paid plan (verified email)', v_renter.id,
      'Store: ' || v_renter.store_name || ', Plan: ' || p_plan_id || ' (' || v_price || '), Ref: ' || COALESCE(trim(p_reference), ''));
  ELSE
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
  END IF;

  RETURN v_renter;
END;
$$;
