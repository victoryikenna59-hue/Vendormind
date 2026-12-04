/*
# Re-grant EXECUTE on developer_list_customers to anon

## Summary
The developer dashboard uses the anon-key Supabase client (no Supabase Auth session).
The function `developer_list_customers` already checks the developer password
server-side and returns no rows if it does not match. Re-granting EXECUTE to anon
is safe because the function itself is the access gate, not the role.

## Security
- The function body validates the password against system_settings.developer_password
  before returning any customer data. Without the correct password, it returns nothing.
- This is a password-gated RPC, not an open data endpoint.
*/

GRANT EXECUTE ON FUNCTION developer_list_customers(text) TO anon;
