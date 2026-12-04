import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

async function isValidPaystackSignature(rawBody: string, signature: string | null): Promise<boolean> {
  if (!signature) return false;
  const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!secret) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const expected = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return expected === signature;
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

    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature");
    if (!(await isValidPaystackSignature(rawBody, signature))) {
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const event = JSON.parse(rawBody);
    if (event?.event !== "charge.success" || event?.data?.status !== "success") {
      return new Response(JSON.stringify({ received: true, ignored: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const data = event.data;
    const reference: string = data.reference;
    const amountKobo: number = data.amount;
    const email: string | undefined = data.customer?.email;
    const metaRenterId: string | undefined = data.metadata?.renter_id;
    const metaPlanId: string | undefined = data.metadata?.plan_id;

    // Resolve the store: metadata first, then fall back to the paying email.
    let renterId = metaRenterId ?? null;
    let planId = metaPlanId ?? null;

    if (renterId) {
      const { data: renter } = await admin
        .from("renters")
        .select("id, subscription_plan")
        .eq("id", renterId)
        .maybeSingle();
      if (!renter) renterId = null;
      else planId = planId ?? renter.subscription_plan;
    }

    if (!renterId && email) {
      const { data: renter } = await admin
        .from("renters")
        .select("id, subscription_plan")
        .eq("email", email)
        .maybeSingle();
      if (renter) {
        renterId = renter.id;
        planId = planId ?? renter.subscription_plan;
      }
    }

    if (!renterId || !planId) {
      return new Response(JSON.stringify({ received: true, unmatched: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await admin.rpc("paystack_activate_subscription", {
      p_renter_id: renterId,
      p_plan_id: planId,
      p_reference: reference,
      p_amount_kobo: amountKobo,
    });

    return new Response(JSON.stringify({ received: true, activated: true }), {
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
