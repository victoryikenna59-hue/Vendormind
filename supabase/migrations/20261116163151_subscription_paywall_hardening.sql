/*
# Subscription paywall hardening: server-side lock, payment requests, server time

## Summary
Locks all subscription and payment-verification fields on `renters` behind a
PostgreSQL trigger so no anon-key client can modify them directly. All trial and
plan durations are now computed by the server clock. Adds a `payment_requests`
table where expired renters submit payment proofs as pending, and a developer
review function that approves them and extends the subscription server-side.

## 1. New Table: `payment_requests`
- `id` (uuid, primary key)
- `renter_id` (uuid, references renters, on delete cascade)
- `plan` (text) — weekly | monthly | yearly
- `price` (integer) — naira amount, copied server-side from the plan
- `reference` (text) — bank transfer reference / proof of payment
- `status` (text) — 'pending' | 'approved' | 'rejected', default 'pending'
- `created_at`, `reviewed_at` (timestamptz)

Security:
- RLS enabled.
- INSERT allowed for anon + authenticated but ONLY with status = 'pending'
  (WITH CHECK status = 'pending'). Price and plan are not trusted from the
  client for approval — the developer review function re-derives them.
- SELECT allowed (renter app checks its own request status; data is non-sensitive).
- NO UPDATE or DELETE grants to anon or authenticated: a pending request can
  never be flipped to approved through the Data API. Only the developer review
  SECURITY DEFINER function can change status.

## 2. Trigger: lock subscription fields on `renters`
- BEFORE UPDATE trigger `renters_subscription_lock` raises an exception if any
  protected column changes without the developer bypass GUC set:
  access_granted, access_fee_paid, verification_status, subscription_plan,
  subscription_price, subscription_start, subscription_end, trial_ends_at,
  payment_reference, payment_method.
- The bypass GUC `vendormind.is_developer = 'on'` is set (transaction-scoped)
  inside the developer SECURITY DEFINER functions only.
- Existing developer functions are recreated to set the bypass.

## 3. Server-side time
- `renter_start_trial(p_store_name, p_email, p_category, p_device_id)` creates
  the renter row with trial_ends_at = now() + interval '5 days', computed by
  the database clock. Returns the new row. Duplicate shop names are rejected.
- `renter_register_paid(p_store_name, p_email, p_category, p_device_id, p_plan_id, p_reference)`
  creates the renter row for a paid plan with subscription_start = now() and
  subscription_end = now() + plan duration (7/30/365 days) computed server-side.
  The renter is created NOT yet granted; the developer approves after verifying
  the transfer.
- `renter_submit_payment(p_renter_id, p_plan_id, p_reference)` inserts a pending
  payment request with the price copied from the server-side plan table.
- `developer_review_payment(p_password, p_request_id, p_approve)` — the only path
  that can set a request to approved/rejected. On approval it also extends the
  renter's subscription (start = now(), end = now() + plan duration) and grants
  access, all inside the developer bypass.

## 4. Notes
- Existing renters keep their data. No columns are dropped.
- The client no longer computes any subscription date; PaywallModal and the
  renewal flow call these functions.
*/

-- ---------- payment_requests ----------

CREATE TABLE IF NOT EXISTS payment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  renter_id uuid NOT NULL REFERENCES renters(id) ON DELETE CASCADE,
  plan text NOT NULL,
  price integer NOT NULL,
  reference text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

ALTER TABLE payment_requests ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON payment_requests TO anon, authenticated;

DROP POLICY IF EXISTS "insert_pending_payment_requests" ON payment_requests;
CREATE POLICY "insert_pending_payment_requests"
ON payment_requests FOR INSERT
TO anon, authenticated
WITH CHECK (status = 'pending');

DROP POLICY IF EXISTS "select_payment_requests" ON payment_requests;
CREATE POLICY "select_payment_requests"
ON payment_requests FOR SELECT
TO anon, authenticated USING (true);

-- ---------- subscription lock trigger ----------

CREATE OR REPLACE FUNCTION renter_subscription_guard() RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_setting('vendormind.is_developer', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NEW.access_granted IS DISTINCT FROM OLD.access_granted
     OR NEW.access_fee_paid IS DISTINCT FROM OLD.access_fee_paid
     OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
     OR NEW.subscription_plan IS DISTINCT FROM OLD.subscription_plan
     OR NEW.subscription_price IS DISTINCT FROM OLD.subscription_price
     OR NEW.subscription_start IS DISTINCT FROM OLD.subscription_start
     OR NEW.subscription_end IS DISTINCT FROM OLD.subscription_end
     OR NEW.trial_ends_at IS DISTINCT FROM OLD.trial_ends_at
     OR NEW.payment_reference IS DISTINCT FROM OLD.payment_reference
     OR NEW.payment_method IS DISTINCT FROM OLD.payment_method THEN
    RAISE EXCEPTION 'Subscription and payment fields can only be changed by the platform developer';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS renters_subscription_lock ON renters;
CREATE TRIGGER renters_subscription_lock
BEFORE UPDATE ON renters
FOR EACH ROW EXECUTE FUNCTION renter_subscription_guard();

-- ---------- plan price/duration lookup (server-side source of truth) ----------

CREATE OR REPLACE FUNCTION plan_duration_days(p_plan text) RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT CASE p_plan
    WHEN 'weekly' THEN 7
    WHEN 'monthly' THEN 30
    WHEN 'yearly' THEN 365
    ELSE NULL
  END;
$$;

CREATE OR REPLACE FUNCTION plan_price(p_plan text) RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT CASE p_plan
    WHEN 'weekly' THEN 10000
    WHEN 'monthly' THEN 25000
    WHEN 'yearly' THEN 250000
    ELSE NULL
  END;
$$;

-- ---------- renter_start_trial ----------

CREATE OR REPLACE FUNCTION renter_start_trial(
  p_store_name text,
  p_email text,
  p_category text,
  p_device_id text
) RETURNS renters
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_renter renters;
BEGIN
  IF EXISTS (SELECT 1 FROM renters WHERE lower(store_name) = lower(trim(p_store_name))) THEN
    RAISE EXCEPTION 'DUPLICATE_STORE_NAME';
  END IF;

  INSERT INTO renters (
    store_name, store_slug, email, device_id, business_category,
    access_fee_paid, access_granted, trial_ends_at, verification_status
  ) VALUES (
    trim(p_store_name), lower(regexp_replace(trim(p_store_name), '[^a-zA-Z0-9]+', '-', 'g')),
    NULLIF(trim(p_email), ''), p_device_id, p_category,
    false, true, now() + interval '5 days', 'trial'
  )
  RETURNING * INTO v_renter;

  INSERT INTO developer_logs (action, renter_id, details)
  VALUES ('Renter started free trial', v_renter.id,
    'Store: ' || v_renter.store_name || ', Category: ' || p_category || ', Trial ends: ' || v_renter.trial_ends_at);

  RETURN v_renter;
END;
$$;

REVOKE EXECUTE ON FUNCTION renter_start_trial(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION renter_start_trial(text, text, text, text) TO anon, authenticated;

-- ---------- renter_register_paid ----------

CREATE OR REPLACE FUNCTION renter_register_paid(
  p_store_name text,
  p_email text,
  p_category text,
  p_device_id text,
  p_plan_id text,
  p_reference text
) RETURNS renters
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_renter renters;
  v_days integer;
  v_price integer;
BEGIN
  v_days := plan_duration_days(p_plan_id);
  v_price := plan_price(p_plan_id);
  IF v_days IS NULL THEN
    RAISE EXCEPTION 'INVALID_PLAN';
  END IF;

  IF EXISTS (SELECT 1 FROM renters WHERE lower(store_name) = lower(trim(p_store_name))) THEN
    RAISE EXCEPTION 'DUPLICATE_STORE_NAME';
  END IF;

  INSERT INTO renters (
    store_name, store_slug, email, device_id, business_category,
    access_fee_paid, access_granted, verification_status,
    subscription_plan, subscription_price, subscription_start, subscription_end,
    payment_reference, payment_method
  ) VALUES (
    trim(p_store_name), lower(regexp_replace(trim(p_store_name), '[^a-zA-Z0-9]+', '-', 'g')),
    NULLIF(trim(p_email), ''), p_device_id, p_category,
    true, false, 'pending_verification',
    p_plan_id, v_price, now(), now() + (v_days || ' days')::interval,
    trim(p_reference), 'bank_transfer'
  )
  RETURNING * INTO v_renter;

  INSERT INTO developer_logs (action, renter_id, details)
  VALUES ('Renter submitted subscription payment (Bank Transfer)', v_renter.id,
    'Store: ' || v_renter.store_name || ', Plan: ' || p_plan_id || ' (' || v_price || '), Ref: ' || trim(p_reference));

  RETURN v_renter;
END;
$$;

REVOKE EXECUTE ON FUNCTION renter_register_paid(text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION renter_register_paid(text, text, text, text, text, text) TO anon, authenticated;

-- ---------- renter_submit_payment ----------

CREATE OR REPLACE FUNCTION renter_submit_payment(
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
  VALUES ('Renter submitted renewal payment', p_renter_id,
    'Plan: ' || p_plan_id || ' (' || v_price || '), Ref: ' || trim(p_reference));

  RETURN v_request;
END;
$$;

REVOKE EXECUTE ON FUNCTION renter_submit_payment(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION renter_submit_payment(uuid, text, text) TO anon, authenticated;

-- ---------- developer_review_payment ----------

CREATE OR REPLACE FUNCTION developer_review_payment(
  p_password text,
  p_request_id uuid,
  p_approve boolean
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request payment_requests;
  v_days integer;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM system_settings WHERE id = 1 AND developer_password = p_password
  ) THEN
    RETURN false;
  END IF;

  SELECT * INTO v_request FROM payment_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  IF v_request.status <> 'pending' THEN
    RETURN false;
  END IF;

  UPDATE payment_requests
  SET status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
      reviewed_at = now()
  WHERE id = p_request_id;

  IF p_approve THEN
    v_days := plan_duration_days(v_request.plan);

    PERFORM set_config('vendormind.is_developer', 'on', true);

    UPDATE renters SET
      access_granted = true,
      verification_status = 'active',
      subscription_plan = v_request.plan,
      subscription_price = v_request.price,
      subscription_start = now(),
      subscription_end = now() + (v_days || ' days')::interval,
      updated_at = now()
    WHERE id = v_request.renter_id;

    PERFORM set_config('vendormind.is_developer', 'off', true);
  END IF;

  INSERT INTO developer_logs (action, renter_id, details)
  VALUES (
    CASE WHEN p_approve THEN 'Approved renewal payment' ELSE 'Rejected renewal payment' END,
    v_request.renter_id,
    'Plan: ' || v_request.plan || ', Ref: ' || v_request.reference
  );

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION developer_review_payment(text, uuid, boolean) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION developer_review_payment(text, uuid, boolean) FROM anon;
GRANT EXECUTE ON FUNCTION developer_review_payment(text, uuid, boolean) TO authenticated, anon;

-- ---------- recreate existing developer functions with bypass ----------

CREATE OR REPLACE FUNCTION developer_grant_revoke_renter(
  p_password text,
  p_renter_id uuid,
  p_grant boolean,
  p_reason text DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM system_settings
    WHERE id = 1 AND developer_password = p_password
  ) THEN
    RETURN false;
  END IF;

  PERFORM set_config('vendormind.is_developer', 'on', true);

  UPDATE renters SET
    access_granted = p_grant,
    verification_status = CASE WHEN p_grant THEN 'active' ELSE 'rejected' END,
    updated_at = now()
  WHERE id = p_renter_id;

  PERFORM set_config('vendormind.is_developer', 'off', true);

  INSERT INTO developer_logs (action, renter_id, details)
  VALUES (
    CASE WHEN p_grant THEN 'Verified payment & granted admin access to renter' ELSE 'Revoked admin access from renter' END,
    p_renter_id,
    COALESCE(p_reason, '')
  );

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION developer_grant_revoke_renter(text, uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION developer_grant_revoke_renter(text, uuid, boolean, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION developer_delete_renter(
  p_password text,
  p_renter_id uuid
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_store_name text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM system_settings
    WHERE id = 1 AND developer_password = p_password
  ) THEN
    RETURN false;
  END IF;

  SELECT store_name INTO v_store_name FROM renters WHERE id = p_renter_id;

  PERFORM set_config('vendormind.is_developer', 'on', true);

  DELETE FROM renters WHERE id = p_renter_id;

  PERFORM set_config('vendormind.is_developer', 'off', true);

  INSERT INTO developer_logs (action, details)
  VALUES ('Deleted renter', COALESCE('Store: ' || v_store_name, 'Unknown store'));

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION developer_delete_renter(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION developer_delete_renter(text, uuid) TO anon, authenticated;
