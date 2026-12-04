import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { ticketId } = await req.json();
    if (!ticketId) {
      return new Response(JSON.stringify({ error: "ticketId is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: ticket, error } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("id", ticketId)
      .maybeSingle();

    if (error || !ticket) {
      return new Response(JSON.stringify({ error: "Ticket not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const timestamp = new Date(ticket.created_at).toLocaleString("en-NG", {
      timeZone: "Africa/Lagos",
    });

    const subject = `[VendorMind Support] New ${ticket.issue_category} ticket from ${ticket.customer_name}`;
    const body = [
      "A new customer support ticket has been submitted.",
      "",
      `Store: ${ticket.store_name}`,
      `Customer Name: ${ticket.customer_name}`,
      `Customer Contact: ${ticket.customer_contact}`,
      `Issue Category: ${ticket.issue_category}`,
      `Timestamp: ${timestamp}`,
      "",
      "Message:",
      ticket.message,
      "",
      `Ticket ID: ${ticket.id}`,
      "",
      "Please review and respond promptly from your admin dashboard.",
    ].join("\n");

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    let emailSent = false;

    if (RESEND_API_KEY) {
      const recipientEmails: string[] = [];

      if (ticket.renter_id) {
        const { data: renter } = await supabase
          .from("renters")
          .select("email")
          .eq("id", ticket.renter_id)
          .maybeSingle();
        if (renter?.email) recipientEmails.push(renter.email);
      }

      const devEmail = Deno.env.get("DEVELOPER_EMAIL");
      if (devEmail) recipientEmails.push(devEmail);

      if (recipientEmails.length > 0) {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "VendorMind Support <support@vendormind.app>",
            to: recipientEmails,
            subject,
            text: body,
          }),
        });
        emailSent = res.ok;
      }
    }

    return new Response(
      JSON.stringify({ success: true, ticketId: ticket.id, emailSent }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
