import { useState, useEffect, useCallback } from "react";
import { LifeBuoy, RefreshCw, Send, CheckCircle2, Clock, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SupportTicketRow } from "@/lib/types";

interface SupportTicketsTabProps {
  renterId?: string;
  showAllStores?: boolean;
}

export function SupportTicketsTab({ renterId, showAllStores = false }: SupportTicketsTabProps) {
  const [tickets, setTickets] = useState<SupportTicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    let query = supabase.from("support_tickets").select("*").order("created_at", { ascending: false });
    if (!showAllStores && renterId) {
      query = query.eq("renter_id", renterId);
    }
    const { data } = await query;
    setTickets(data ?? []);
    setLoading(false);
  }, [renterId, showAllStores]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const handleReply = async (ticketId: string) => {
    if (!replyText.trim()) return;
    setSaving(true);
    await supabase
      .from("support_tickets")
      .update({
        admin_reply: replyText.trim(),
        replied_at: new Date().toISOString(),
        status: "in_progress",
        updated_at: new Date().toISOString(),
      })
      .eq("id", ticketId);
    setSaving(false);
    setReplyingTo(null);
    setReplyText("");
    fetchTickets();
  };

  const handleResolve = async (ticketId: string) => {
    await supabase
      .from("support_tickets")
      .update({ status: "resolved", updated_at: new Date().toISOString() })
      .eq("id", ticketId);
    fetchTickets();
  };

  const handleReopen = async (ticketId: string) => {
    await supabase
      .from("support_tickets")
      .update({ status: "open", updated_at: new Date().toISOString() })
      .eq("id", ticketId);
    fetchTickets();
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      open: "bg-amber-100 text-amber-700",
      in_progress: "bg-blue-100 text-blue-700",
      resolved: "bg-emerald-100 text-emerald-700",
    };
    return map[status] ?? "bg-slate-100 text-slate-600";
  };

  const statusLabel = (status: string) => {
    const map: Record<string, string> = {
      open: "Open",
      in_progress: "In Progress",
      resolved: "Resolved",
    };
    return map[status] ?? status;
  };

  const openCount = tickets.filter((t) => t.status === "open").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <LifeBuoy className="h-5 w-5 text-emerald-600" />
            Support Tickets
            {openCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                {openCount} open
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-400">
            {showAllStores
              ? "All customer support tickets across every store on the platform."
              : "Customer support tickets submitted from your store."}
          </p>
        </div>
        <button onClick={fetchTickets} className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-400">Loading tickets...</div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <LifeBuoy className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <p className="text-sm font-medium text-slate-500">No support tickets yet</p>
          <p className="mt-1 text-xs text-slate-400">When customers report issues from your store, they'll appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <div key={ticket.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusBadge(ticket.status)}`}>
                      {statusLabel(ticket.status)}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {ticket.issue_category}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-800">{ticket.customer_name}</h3>
                  <p className="text-xs text-slate-500">{ticket.customer_contact}</p>
                  {showAllStores && (
                    <p className="mt-0.5 text-xs font-medium text-emerald-600">{ticket.store_name}</p>
                  )}
                </div>
                <p className="text-[10px] text-slate-400">
                  {new Date(ticket.created_at).toLocaleString("en-NG", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>

              <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">{ticket.message}</p>

              {ticket.admin_reply && (
                <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-blue-600">
                    <MessageCircle className="h-3 w-3" /> Admin Reply
                  </p>
                  <p className="mt-1 text-xs text-slate-700">{ticket.admin_reply}</p>
                </div>
              )}

              {replyingTo === ticket.id ? (
                <div className="mt-3 space-y-2">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your reply to the customer..."
                    rows={3}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-emerald-400 focus:bg-white"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleReply(ticket.id)}
                      disabled={saving || !replyText.trim()}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
                    >
                      <Send className="h-3 w-3" /> {saving ? "Sending..." : "Send Reply"}
                    </button>
                    <button
                      onClick={() => { setReplyingTo(null); setReplyText(""); }}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-2">
                  {ticket.status !== "resolved" && (
                    <>
                      <button
                        onClick={() => { setReplyingTo(ticket.id); setReplyText(ticket.admin_reply ?? ""); }}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        <MessageCircle className="h-3 w-3" /> {ticket.admin_reply ? "Edit Reply" : "Reply"}
                      </button>
                      <button
                        onClick={() => handleResolve(ticket.id)}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="h-3 w-3" /> Mark Resolved
                      </button>
                    </>
                  )}
                  {ticket.status === "resolved" && (
                    <button
                      onClick={() => handleReopen(ticket.id)}
                      className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-100"
                    >
                      <Clock className="h-3 w-3" /> Reopen
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
