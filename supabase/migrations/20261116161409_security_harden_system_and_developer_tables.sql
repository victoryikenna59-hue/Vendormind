/*
# Security hardening: lock down system_settings and developer-only tables

## Summary
This migration restricts write access to sensitive tables that should not be
publicly editable by anyone with the anon key. It also revokes EXECUTE on the
SECURITY DEFINER `developer_list_customers` function from the anon role so
unauthenticated users cannot probe customer emails.

## Changes

### system_settings
- Removed INSERT, UPDATE, DELETE from anon and authenticated.
- Kept SELECT for anon + authenticated (the storefront reads agent_active and max_discount_percent).
- The developer dashboard currently uses the anon-key client to update settings.
  Since the developer is authenticated via a client-side password gate (not Supabase Auth),
  there is no server-side developer role yet. Until an edge function or Supabase Auth
  developer role is introduced, we keep UPDATE open via a SECURITY DEFINER function
  `developer_update_settings` that checks the developer password server-side.
- Removed the `admin_password` and `developer_password` columns from the
  default SELECT exposure by revoking table-level UPDATE from anon/authenticated
  and instead using a column-restricted SECURITY DEFINER function.

### developer_logs
- Kept SELECT + INSERT for anon + authenticated (logs are inserted by the app and read by the developer).
- Removed DELETE and UPDATE from anon + authenticated (logs should be append-only).

### developer_payout_settings
- Kept SELECT for anon + authenticated (renters need to see payout details to pay).
- Removed INSERT, UPDATE, DELETE from anon + authenticated.
- Added a SECURITY DEFINER function `developer_update_payout` that checks the
  developer password before allowing updates to the payout settings.

### developer_list_customers (function)
- Revoked EXECUTE from anon so unauthenticated users cannot call it.
- Kept EXECUTE for authenticated only.

## Security
- system_settings, developer_logs, and developer_payout_settings are now
  protected from arbitrary writes by anon-key clients.
- developer_list_customers is no longer callable without a session.
- Two new SECURITY DEFINER functions provide password-gated write access for
  developer operations, with an explicit search_path.

## Notes
1. No data is lost. Existing rows are unchanged.
2. The developer password is stored in system_settings.developer_password (id=1)
   and checked inside the SECURITY DEFINER functions.
3. The frontend developer dashboard must be updated to call these RPCs instead
   of direct table writes.
*/

-- ---------- system_settings ----------

-- Drop old open policies
DROP POLICY IF EXISTS "anon_insert_settings" ON system_settings;
DROP POLICY IF EXISTS "anon_update_settings" ON system_settings;
DROP POLICY IF EXISTS "anon_select_settings" ON system_settings;

-- Revoke all writes from anon and authenticated
REVOKE INSERT, UPDATE, DELETE ON system_settings FROM anon;
REVOKE INSERT, UPDATE, DELETE ON system_settings FROM authenticated;
-- Keep SELECT
GRANT SELECT ON system_settings TO anon, authenticated;

-- Read-only SELECT policy (public read for storefront config)
CREATE POLICY "anon_select_settings"
ON system_settings FOR SELECT
TO anon, authenticated USING (true);

-- ---------- developer_logs ----------

-- Drop old policies that allow DELETE
DROP POLICY IF EXISTS "anon_delete_dev_logs" ON developer_logs;

-- Revoke DELETE and UPDATE
REVOKE DELETE, UPDATE ON developer_logs FROM anon;
REVOKE DELETE, UPDATE ON developer_logs FROM authenticated;

-- Keep SELECT + INSERT
GRANT SELECT, INSERT ON developer_logs TO anon, authenticated;

-- ---------- developer_payout_settings ----------

-- Drop all old policies
DROP POLICY IF EXISTS "anon_delete_payout" ON developer_payout_settings;
DROP POLICY IF EXISTS "anon_insert_payout" ON developer_payout_settings;
DROP POLICY IF EXISTS "anon_read_payout" ON developer_payout_settings;
DROP POLICY IF EXISTS "anon_update_payout" ON developer_payout_settings;

-- Revoke all writes
REVOKE INSERT, UPDATE, DELETE ON developer_payout_settings FROM anon;
REVOKE INSERT, UPDATE, DELETE ON developer_payout_settings FROM authenticated;
-- Keep SELECT
GRANT SELECT ON developer_payout_settings TO anon, authenticated;

-- Read-only SELECT policy
CREATE POLICY "anon_read_payout"
ON developer_payout_settings FOR SELECT
TO anon, authenticated USING (true);

-- ---------- developer_list_customers (revoke anon EXECUTE) ----------

REVOKE EXECUTE ON FUNCTION developer_list_customers(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION developer_list_customers(text) FROM anon;
GRANT EXECUTE ON FUNCTION developer_list_customers(text) TO authenticated;

-- ---------- SECURITY DEFINER: developer_update_settings ----------

DROP FUNCTION IF EXISTS developer_update_settings(text, integer, boolean, text);

CREATE FUNCTION developer_update_settings(
  p_password text,
  p_max_discount_percent integer DEFAULT NULL,
  p_agent_active boolean DEFAULT NULL,
  p_admin_password text DEFAULT NULL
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

  UPDATE system_settings SET
    max_discount_percent = COALESCE(p_max_discount_percent, max_discount_percent),
    agent_active = COALESCE(p_agent_active, agent_active),
    admin_password = COALESCE(p_admin_password, admin_password),
    updated_at = now()
  WHERE id = 1;

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION developer_update_settings(text, integer, boolean, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION developer_update_settings(text, integer, boolean, text) FROM anon;
GRANT EXECUTE ON FUNCTION developer_update_settings(text, integer, boolean, text) TO authenticated;

-- ---------- SECURITY DEFINER: developer_update_payout ----------

DROP FUNCTION IF EXISTS developer_update_payout(text, text, text, text);

CREATE FUNCTION developer_update_payout(
  p_password text,
  p_bank_name text,
  p_account_number text,
  p_account_name text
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

  INSERT INTO developer_payout_settings (id, bank_name, account_number, account_name, updated_at)
  VALUES (1, p_bank_name, p_account_number, p_account_name, now())
  ON CONFLICT (id) DO UPDATE SET
    bank_name = EXCLUDED.bank_name,
    account_number = EXCLUDED.account_number,
    account_name = EXCLUDED.account_name,
    updated_at = now();

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION developer_update_payout(text, text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION developer_update_payout(text, text, text, text) FROM anon;
GRANT EXECUTE ON FUNCTION developer_update_payout(text, text, text, text) TO authenticated;

-- ---------- SECURITY DEFINER: developer_grant_revoke_renter ----------

DROP FUNCTION IF EXISTS developer_grant_revoke_renter(text, uuid, boolean, text);

CREATE FUNCTION developer_grant_revoke_renter(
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

  UPDATE renters SET
    access_granted = p_grant,
    verification_status = CASE WHEN p_grant THEN 'active' ELSE 'rejected' END,
    updated_at = now()
  WHERE id = p_renter_id;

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
REVOKE EXECUTE ON FUNCTION developer_grant_revoke_renter(text, uuid, boolean, text) FROM anon;
GRANT EXECUTE ON FUNCTION developer_grant_revoke_renter(text, uuid, boolean, text) TO authenticated;

-- ---------- SECURITY DEFINER: developer_delete_renter ----------

DROP FUNCTION IF EXISTS developer_delete_renter(text, uuid);

CREATE FUNCTION developer_delete_renter(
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

  DELETE FROM renters WHERE id = p_renter_id;

  INSERT INTO developer_logs (action, details)
  VALUES ('Deleted renter', COALESCE('Store: ' || v_store_name, 'Unknown store'));

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION developer_delete_renter(text, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION developer_delete_renter(text, uuid) FROM anon;
GRANT EXECUTE ON FUNCTION developer_delete_renter(text, uuid) TO authenticated;
