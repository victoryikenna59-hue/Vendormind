import { useState } from "react";
import { X, LifeBuoy, Send, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SUPPORT_CATEGORIES } from "@/lib/types";

interface SupportModalProps {
  renterId: string;
  storeName: string;
  onClose: () => void;
}

export function SupportModal({ renterId, storeName, onClose }: SupportModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [contact, setContact] = useState("");
  const [category, setCategory] = useState<string>(SUPPORT_CATEGORIES[0]);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    if (!customerName.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!contact.trim()) {
      setError("Please enter your email or phone number.");
      return;
    }
    if (!message.trim()) {
      setError("Please describe your issue.");
      return;
    }

    setSubmitting(true);
    const { data, error: insertError } = await supabase
      .from("support_tickets")
      .insert({
        renter_id: renterId,
        store_name: storeName,
        customer_name: customerName.trim(),
        customer_contact: contact.trim(),
        issue_category: category,
        message: message.trim(),
        status: "open",
      })
      .select()
      .single();

    if (insertError || !data) {
      setError("Could not submit your ticket. Please try again.");
      setSubmitting(false);
      return;
    }

    try {
      await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-support-alert`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ ticketId: data.id }),
      });
    } catch {
      // Email alert is best-effort; ticket is saved regardless
    }

    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-4">
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Report an Issue / Contact Support</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 transition-colors hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="flex flex-col items-center py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-500" />
              <p className="mt-3 text-base font-bold text-slate-800">Ticket Submitted!</p>
              <p className="mt-1 text-xs text-slate-500">
                Your issue has been sent to {storeName} and the VendorMind team. They'll get back to you at the contact details you provided.
              </p>
              <button
                onClick={onClose}
                className="mt-5 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-white hover:bg-emerald-600"
              >
                Done
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Store: <span className="font-semibold text-slate-600">{storeName}</span>
              </p>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Your Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => { setCustomerName(e.target.value); setError(""); }}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Email or Phone Number</label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => { setContact(e.target.value); setError(""); }}
                  placeholder="your@email.com or 08012345678"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Issue Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                >
                  {SUPPORT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Message / Issue Description</label>
                <textarea
                  value={message}
                  onChange={(e) => { setMessage(e.target.value); setError(""); }}
                  placeholder="Describe your issue in detail..."
                  rows={4}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              {error && (
                <p className="flex items-center gap-1.5 text-xs text-red-500">
                  <AlertCircle className="h-3.5 w-3.5" />{error}
                </p>
              )}

              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-white transition-all hover:bg-emerald-600 active:scale-[0.98] disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {submitting ? "Submitting..." : "Submit Ticket"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
