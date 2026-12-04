/*
# Add admin_update_settings RPC for AdminDashboard settings saves

## Summary
The AdminDashboard component authenticates with `admin_password` (not the developer
password) and needs to update system_settings. Since direct table UPDATE was revoked
from anon/authenticated, we add a SECURITY DEFINER function that checks admin_password.

## Security
- The function checks admin_password against system_settings before updating.
- Only max_discount_percent, agent_active, and admin_password itself can be changed.
- EXECUTE is revoked from PUBLIC and anon; granted to authenticated only.
  Since the AdminDashboard uses the anon-key client, we also grant to anon because
  the function is password-gated server-side (same pattern as developer_list_customers).
*/

DROP FUNCTION IF EXISTS admin_update_settings(text, integer, boolean, text);

CREATE FUNCTION admin_update_settings(
  p_admin_password text,
  p_max_discount_percent integer DEFAULT NULL,
  p_agent_active boolean DEFAULT NULL,
  p_new_admin_password text DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM system_settings
    WHERE id = 1 AND admin_password = p_admin_password
  ) THEN
    RETURN false;
  END IF;

  UPDATE system_settings SET
    max_discount_percent = COALESCE(p_max_discount_percent, max_discount_percent),
    agent_active = COALESCE(p_agent_active, agent_active),
    admin_password = COALESCE(p_new_admin_password, admin_password),
    updated_at = now()
  WHERE id = 1;

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION admin_update_settings(text, integer, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_update_settings(text, integer, boolean, text) TO anon, authenticated;
