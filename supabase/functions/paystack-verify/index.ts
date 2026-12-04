import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const paystackSecret = Deno.env.get("PAYSTACK_SECRET_KEY");
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // GET: hand the frontend the public key for inline checkout (not secret).
    if (req.method === "GET") {
      return new Response(
        JSON.stringify({ publicKey: paystackSecret ? Deno.env.get("PAYSTACK_PUBLIC_KEY") ?? null : null, configured: !!Deno.env.get("PAYSTACK_PUBLIC_KEY") }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!paystackSecret) {
      return new Response(JSON.stringify({ error: "Paystack is not configured" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Only an authenticated renter may verify a payment for their own store.
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Sign in required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { reference, renterId, planId } = await req.json();
    if (!reference || !renterId || !planId) {
      return new Response(JSON.stringify({ error: "reference, renterId and planId are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // The renter must own the store they are paying for.
    const { data: renter } = await admin
      .from("renters")
      .select("id, auth_user_id")
      .eq("id", renterId)
      .maybeSingle();
    if (!renter || renter.auth_user_id !== userData.user.id) {
      return new Response(JSON.stringify({ error: "Not your store" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify directly against Paystack — never trust the client's claim.
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${paystackSecret}` } },
    );
    const verifyData = await verifyRes.json();
    if (!verifyRes.ok || verifyData?.data?.status !== "success") {
      return new Response(JSON.stringify({ verified: false, status: verifyData?.data?.status ?? "failed" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: activateError } = await admin.rpc("paystack_activate_subscription", {
      p_renter_id: renterId,
      p_plan_id: planId,
      p_reference: reference,
      p_amount_kobo: verifyData.data.amount,
    });
    if (activateError) {
      return new Response(JSON.stringify({ verified: false, error: "Activation failed" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ verified: true, planId }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
