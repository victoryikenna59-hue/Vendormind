/*
# Paystack auto-activation + developer cleanup plumbing

1. Purpose
Support automated payment verification: when Paystack confirms a successful
charge (via webhook or verification API), the renter's subscription is
activated immediately without manual developer approval.

2. New Functions
- `paystack_activate_subscription(p_renter_id, p_plan_id, p_reference, p_amount_kobo)` —
  SECURITY DEFINER. Called only by the Paystack edge function using the
  service role. Validates the paid amount against the server-side plan price,
  activates the renter (access_granted, active status, plan, server-computed
  subscription_end = now() + plan duration), and logs the activation.
  Uses the existing developer-bypass setting so the subscription guard trigger
  permits the update. Idempotent: re-calls for the same reference do nothing.

3. Security
- EXECUTE granted to `service_role` only. Anon/authenticated cannot call it.
- No table or column changes; fully non-destructive.
*/

CREATE OR REPLACE FUNCTION paystack_activate_subscription(
  p_renter_id uuid,
  p_plan_id text,
  p_reference text,
  p_amount_kobo integer
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer;
  v_price integer;
BEGIN
  IF EXISTS (
    SELECT 1 FROM developer_logs
    WHERE action = 'Paystack payment confirmed' AND renter_id = p_renter_id
      AND details LIKE '%Ref: ' || p_reference || '%'
  ) THEN
    RETURN true;
  END IF;

  v_days := plan_duration_days(p_plan_id);
  v_price := plan_price(p_plan_id);
  IF v_days IS NULL OR v_price IS NULL THEN
    RAISE EXCEPTION 'INVALID_PLAN';
  END IF;

  -- Paystack reports kobo; the plan table stores naira.
  IF p_amount_kobo IS NULL OR p_amount_kobo < v_price * 100 THEN
    RAISE EXCEPTION 'AMOUNT_MISMATCH';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM renters WHERE id = p_renter_id) THEN
    RAISE EXCEPTION 'RENTER_NOT_FOUND';
  END IF;

  PERFORM set_config('vendormind.is_developer', 'on', true);

  UPDATE renters SET
    access_fee_paid = true,
    access_granted = true,
    is_trial = false,
    verification_status = 'active',
    subscription_plan = p_plan_id,
    subscription_price = v_price,
    subscription_start = now(),
    subscription_end = now() + (v_days || ' days')::interval,
    payment_reference = p_reference,
    payment_method = 'paystack',
    updated_at = now()
  WHERE id = p_renter_id;

  PERFORM set_config('vendormind.is_developer', 'off', true);

  INSERT INTO developer_logs (action, renter_id, details)
  VALUES ('Paystack payment confirmed', p_renter_id,
    'Plan: ' || p_plan_id || ' (' || v_price || '), Ref: ' || p_reference);

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION paystack_activate_subscription(uuid, text, text, integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION paystack_activate_subscription(uuid, text, text, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION paystack_activate_subscription(uuid, text, text, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION paystack_activate_subscription(uuid, text, text, integer) TO service_role;
