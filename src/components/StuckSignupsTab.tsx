import { useCallback, useEffect, useState } from "react";
import { UserX, Trash2, Loader2, RefreshCw, AlertCircle, MailX, ShieldCheck, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface StuckAccount {
  user_id: string;
  email: string;
  created_at: string | null;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
  has_store: boolean;
}

interface DeleteResult {
  email: string;
  deleted: boolean;
  error?: string;
}

const CLEANUP_FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cleanup-stuck-signups`;

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function StuckSignupsTab({ devPassword }: { devPassword: string }) {
  const [accounts, setAccounts] = useState<StuckAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [lastResults, setLastResults] = useState<DeleteResult[] | null>(null);

  const callCleanup = useCallback(async (body: Record<string, unknown>) => {
    const res = await fetch(CLEANUP_FUNCTION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ developerPassword: devPassword, ...body }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error ?? "Request failed");
    return data;
  }, [devPassword]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await callCleanup({ action: "list" });
      setAccounts(Array.isArray(data.stuck) ? data.stuck : []);
    } catch (err) {
      setError(err instanceof Error && err.message === "Unauthorized"
        ? "Not authorized. Check the developer password."
        : "Could not load incomplete sign-ups. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [callCleanup]);

  useEffect(() => {
    load();
  }, [load]);

  const deleteEmails = async (emails: string[]) => {
    setError("");
    setDeleting(true);
    try {
      const data = await callCleanup({ action: "delete", emails });
      const results: DeleteResult[] = data.results ?? [];
      setLastResults(results);
      setAccounts((prev) => prev.filter((a) => !results.find((r) => r.email === a.email && r.deleted)));
      setSelected(new Set());
    } catch {
      setError("Could not delete the selected records. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const toggle = (email: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });
  };

  if (loading) return <div className="p-8 text-center text-sm text-slate-400">Scanning for incomplete sign-ups...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
            <MailX className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Incomplete / Stuck Sign-Ups</h2>
            <p className="text-xs text-slate-400">
              {accounts.length === 0
                ? "Every registered email is fully set up."
                : `${accounts.length} account${accounts.length > 1 ? "s" : ""} started registration but never completed setup. Deleting frees the email for fresh signup.`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          {accounts.length > 0 && (
            <button
              onClick={() => deleteEmails(accounts.map((a) => a.email))}
              disabled={deleting}
              className="flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-50"
            >
              {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              Bulk Clean Up ({accounts.length})
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="flex items-center gap-1.5 rounded-xl bg-red-50 p-3 text-xs text-red-600"><AlertCircle className="h-3.5 w-3.5" />{error}</p>
      )}

      {lastResults && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
          {lastResults.filter((r) => r.deleted).length} of {lastResults.length} record(s) deleted. Those emails can now sign up again.
        </div>
      )}

      {accounts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <ShieldCheck className="mx-auto mb-2 h-8 w-8 text-emerald-500" />
          <p className="text-sm font-semibold text-slate-700">All clean</p>
          <p className="mt-1 text-xs text-slate-400">No stuck registrations found. Every auth account is linked to an active store.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
          <div className="border-b border-slate-100 px-5 py-3">
            <h3 className="text-sm font-bold text-slate-900">Stuck Accounts</h3>
          </div>
          <ul className="divide-y divide-slate-100">
            {accounts.map((a) => (
              <li key={a.user_id} className="flex items-center justify-between gap-3 px-5 py-3">
                <label className="flex min-w-0 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selected.has(a.email)}
                    onChange={() => toggle(a.email)}
                    className="h-4 w-4 flex-shrink-0 accent-red-500"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-800">{a.email}</span>
                    <span className="block text-[11px] text-slate-400">
                      Started {formatDate(a.created_at)} · {a.email_confirmed_at ? "Email confirmed" : "Email NOT confirmed"} · {a.has_store ? "Store incomplete" : "No store created"}
                      {a.last_sign_in_at ? ` · Last sign-in ${formatDate(a.last_sign_in_at)}` : " · Never signed in"}
                    </span>
                  </span>
                </label>
                <button
                  onClick={() => deleteEmails([a.email])}
                  disabled={deleting}
                  className="flex flex-shrink-0 items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[10px] font-bold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                  title="Purge this auth record so the email can sign up again"
                >
                  {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                  Delete & Reset Email
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-xl bg-slate-50 p-4 text-[11px] leading-relaxed text-slate-500">
        <p className="mb-1 flex items-center gap-1.5 font-semibold text-slate-600"><Check className="h-3.5 w-3.5 text-emerald-500" /> Safe cleanup</p>
        Deleting removes the authentication record and any half-created store linked to it. The email address is freed immediately, so the person can restart registration without seeing "Email already registered". Active stores are never listed here.
      </div>
    </div>
  );
}
