import { useEffect, useMemo, useState } from "react";
import { Users, Radio, Search, AlertCircle, Mail, Store, ShieldCheck, ShieldOff, Trash2, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { usePresence } from "@/lib/usePresence";

interface CustomerAccount {
  id: string;
  email: string;
  created_at: string;
}

interface RenterAccount {
  id: string;
  store_name: string;
  email: string | null;
  business_category: string;
  access_granted: boolean;
  auth_user_id: string | null;
  created_at: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function DeveloperUsersTab({ devPassword }: { devPassword: string }) {
  const onlineCount = usePresence(null, "visitor", false);
  const [customers, setCustomers] = useState<CustomerAccount[]>([]);
  const [renters, setRenters] = useState<RenterAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchDirectory = async () => {
    const [customerRes, renterRes] = await Promise.all([
      supabase.rpc("developer_list_customers", { p_password: devPassword }),
      supabase
        .from("renters")
        .select("id, store_name, email, business_category, access_granted, auth_user_id, created_at")
        .order("created_at", { ascending: false }),
    ]);
    if (customerRes.error || renterRes.error) {
      setError("Could not load the user directory. Please refresh and try again.");
    } else {
      setCustomers(Array.isArray(customerRes.data) ? (customerRes.data as CustomerAccount[]) : []);
      setRenters(Array.isArray(renterRes.data) ? (renterRes.data as RenterAccount[]) : []);
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      await fetchDirectory();
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devPassword]);

  const deleteRenter = async (id: string) => {
    setError("");
    setDeletingId(id);
    const { error: rpcError } = await supabase.rpc("developer_delete_renter_auth", {
      p_password: devPassword,
      p_renter_id: id,
    });
    setDeletingId(null);
    if (rpcError) {
      setError("Could not delete the store record. Please try again.");
      return;
    }
    setRenters((prev) => prev.filter((r) => r.id !== id));
  };

  const q = query.trim().toLowerCase();
  const filteredCustomers = useMemo(
    () => customers.filter((c) => !q || c.email.toLowerCase().includes(q)),
    [customers, q]
  );
  const filteredRenters = useMemo(
    () => renters.filter((r) => !q || r.store_name.toLowerCase().includes(q) || (r.email ?? "").toLowerCase().includes(q)),
    [renters, q]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Online Now</p>
            <Radio className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{onlineCount}</p>
          <p className="mt-1 text-xs text-slate-400">Live across all pages</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Customer Accounts</p>
            <Users className="h-4 w-4 text-blue-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{customers.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Store Admins</p>
            <Store className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{renters.length}</p>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by email or store name..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100"
        />
      </div>

      {error && (
        <p className="flex items-center gap-1.5 rounded-xl bg-red-50 p-3 text-xs text-red-600"><AlertCircle className="h-3.5 w-3.5" />{error}</p>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-400">Loading user directory...</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3">
              <h3 className="text-sm font-bold text-slate-900">Customer Accounts</h3>
            </div>
            {filteredCustomers.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">No customer accounts found.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredCustomers.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="flex min-w-0 items-center gap-2 text-sm text-slate-700">
                      <Mail className="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
                      <span className="truncate">{c.email}</span>
                    </span>
                    <span className="flex-shrink-0 text-xs text-slate-400">{formatDate(c.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3">
              <h3 className="text-sm font-bold text-slate-900">Store Admin Accounts</h3>
            </div>
            {filteredRenters.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">No store admin accounts found.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredRenters.map((r) => (
                  <li key={r.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate text-sm font-semibold text-slate-800">{r.store_name}</span>
                      <span className="flex flex-shrink-0 items-center gap-1.5">
                        <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.auth_user_id ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-500"}`}
                          title={r.auth_user_id ? "This store has a verified email/password account" : "No verified account linked — orphaned test record"}
                        >
                          {r.auth_user_id ? <ShieldCheck className="h-3 w-3" /> : <ShieldOff className="h-3 w-3" />}
                          {r.auth_user_id ? "Verified" : "No account"}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.access_granted ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                          {r.access_granted ? "Active" : "Pending"}
                        </span>
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{r.email ?? "No email on file"} · {r.business_category}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-400">Registered {formatDate(r.created_at)}</span>
                      <button
                        onClick={() => deleteRenter(r.id)}
                        disabled={deletingId === r.id}
                        className="flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-[10px] font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                        title={r.auth_user_id ? "Deletes the store and its linked verified account" : "Deletes this orphaned store record"}
                      >
                        {deletingId === r.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                        Delete / Reset Store
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
