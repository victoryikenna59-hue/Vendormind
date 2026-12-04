import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface StuckAccount {
  user_id: string;
  email: string;
  created_at: string | null;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
  has_store: boolean;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // The caller must know the developer master password; it is checked here
    // server-side so the cleanup power is never exposed to the browser.
    const { action, emails } = await req.json();
    const developerPassword = await req.headers.get("x-dev-password");
    const devPasswordFromBody = (await req.json()).developerPassword;
    const password = developerPassword ?? devPasswordFromBody;

    const { data: settings } = await admin
      .from("system_settings")
      .select("developer_password")
      .eq("id", 1)
      .maybeSingle();
    if (!settings || settings.developer_password !== password) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // List: find auth accounts with no linked, access-granted store.
    if (action === "list") {
      const { data: authUsersData } = await admin.auth.admin.listUsers({ perPage: 500 });
      const users = authUsersData?.users ?? [];

      const { data: renters } = await admin.from("renters").select("auth_user_id, access_granted");
      const linked = new Set<string>(
        (renters ?? []).filter((r: { auth_user_id: string | null; access_granted: boolean }) => r.access_granted && r.auth_user_id)
          .map((r: { auth_user_id: string | null }) => r.auth_user_id as string),
      );

      const stuck: StuckAccount[] = users
        .filter((u) => !linked.has(u.id))
        .map((u) => ({
          user_id: u.id,
          email: u.email ?? "(no email)",
          created_at: u.created_at ?? null,
          email_confirmed_at: u.email_confirmed_at ?? null,
          last_sign_in_at: u.last_sign_in_at ?? null,
          has_store: (renters ?? []).some((r: { auth_user_id: string | null }) => r.auth_user_id === u.id),
        }));

      return new Response(JSON.stringify({ stuck }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Delete: purge one or more auth accounts entirely (admin.deleteUser),
    // which frees the email for fresh signup. Any orphaned store row linked
    // to the account is removed as well.
    if (action === "delete") {
      if (!Array.isArray(emails) || emails.length === 0) {
        return new Response(JSON.stringify({ error: "emails array required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const results: { email: string; deleted: boolean; error?: string }[] = [];

      for (const email of emails as string[]) {
        const { data: userData } = await admin.auth.admin.listUsers({ perPage: 500 });
        const user = userData?.users?.find((u) => u.email?.toLowerCase() === String(email).toLowerCase());
        if (!user) {
          results.push({ email, deleted: false, error: "not found" });
          continue;
        }

        await admin.from("renters").delete().eq("auth_user_id", user.id);

        const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
        results.push({ email, deleted: !deleteError, error: deleteError?.message });
      }

      return new Response(JSON.stringify({ results }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
