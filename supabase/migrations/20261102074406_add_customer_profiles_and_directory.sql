/*
# Customer accounts, sign-up trigger, and developer-only customer directory

Plain English: customers now sign in with a one-time code sent to their email. Each new
account gets a row in customer_profiles automatically. The developer can list every customer
account, but only by supplying the developer password, so customer emails are not readable by
the public.

## New Tables
### customer_profiles
- id (uuid, primary key) - same ID as the sign-in account
- email (text) - the customer's email address
- created_at (timestamptz)

## New Functions
- handle_new_customer(): copies each new sign-in account into customer_profiles.
- developer_list_customers(p_password text): returns all customer accounts, newest first,
  only when p_password matches the developer password in system_settings.

## Security
- RLS enabled on customer_profiles. Signed-in customers can read only their own row.
  No public insert, update, or delete.
- handle_new_customer is not callable by any client role.
- developer_list_customers is callable by anon and authenticated, and returns nothing if the
  password is wrong.

## Notes
1. Statements are idempotent and safe to re-run.
2. Existing sign-in accounts are copied in as well, so the directory is complete.
*/

CREATE TABLE IF NOT EXISTS customer_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE customer_profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON customer_profiles TO authenticated;

DROP POLICY IF EXISTS "select_own_customer_profile" ON customer_profiles;
CREATE POLICY "select_own_customer_profile" ON customer_profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION handle_new_customer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.customer_profiles (id, email)
  VALUES (NEW.id, COALESCE(NEW.email, ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION handle_new_customer() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_customer ON auth.users;
CREATE TRIGGER on_auth_user_created_customer
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_customer();

INSERT INTO customer_profiles (id, email)
SELECT id, COALESCE(email, '') FROM auth.users
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION developer_list_customers(p_password text)
RETURNS TABLE (id uuid, email text, created_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_password IS NULL OR p_password <> (SELECT developer_password FROM system_settings WHERE system_settings.id = 1) THEN
    RETURN;
  END IF;
  RETURN QUERY
    SELECT cp.id, cp.email, cp.created_at
    FROM customer_profiles cp
    ORDER BY cp.created_at DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION developer_list_customers(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION developer_list_customers(text) TO anon, authenticated;
