import { useState, useEffect, useCallback } from "react";
import {
  Brain,
  Lock,
  LogOut,
  ArrowLeft,
  AlertCircle,
  Users,
  Activity,
  DollarSign,
  TrendingUp,
  Check,
  X,
  UserCheck,
  UserX,
  Trash2,
  Shield,
  Eye,
  Building2,
  Save,
  BadgeCheck,
  LifeBuoy,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { RenterRow, DeveloperLogRow, DeveloperPayoutRow, SUBSCRIPTION_PLANS } from "@/lib/types";
import { formatNaira } from "@/data/products";
import { SupportTicketsTab } from "@/components/SupportTicketsTab";
import { DeveloperUsersTab } from "@/components/DeveloperUsersTab";
import { StuckSignupsTab } from "@/components/StuckSignupsTab";

const DEV_PASSWORD = "Ikenna-Tech#@2026project";

type Tab = "overview" | "users" | "stuck" | "renters" | "payout" | "logs" | "support";

export function DeveloperDashboard({ onExit }: { onExit: () => void }) {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  useEffect(() => {
    if (sessionStorage.getItem("vendormind_dev") === "true") setAuthed(true);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === DEV_PASSWORD) {
      setAuthed(true);
      sessionStorage.setItem("vendormind_dev", "true");
      setError("");
    } else {
      setError("Incorrect developer password.");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("vendormind_dev");
    setAuthed(false);
    setPassword("");
  };

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-black px-4">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500 to-red-700 shadow-lg shadow-red-500/30">
              <Shield className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-extrabold text-white">Developer Access — Ikenna-Tech</h1>
            <p className="mt-1 text-sm text-slate-400">Reserved for the platform developer only.</p>
          </div>
          <form onSubmit={handleLogin} className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
            <div className="mb-4">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">Developer Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter master password..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-600 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-red-400 focus:ring-2 focus:ring-red-500/20"
                />
              </div>
              {error && <p className="mt-2 flex items-center gap-1.5 text-xs text-red-400"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}
            </div>
            <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-red-500 to-red-600 py-3 text-sm font-bold text-white transition-all hover:from-red-600 hover:to-red-700 active:scale-[0.98]">
              Access Developer Console
            </button>
            <button type="button" onClick={onExit} className="mt-3 w-full text-center text-xs text-slate-400 hover:text-slate-200">← Back to store</button>
          </form>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
    { id: "overview", label: "Overview", icon: Activity },
    { id: "users", label: "User Directory", icon: Users },
    { id: "stuck", label: "Stuck Sign-Ups", icon: UserX },
    { id: "renters", label: "Renter Management", icon: Users },
    { id: "payout", label: "Payout Settings", icon: Building2 },
    { id: "logs", label: "Activity Logs", icon: TrendingUp },
    { id: "support", label: "Support Tickets", icon: LifeBuoy },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-red-500 to-red-700">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900">Developer Console · Ikenna-Tech</h1>
              <p className="text-[11px] text-slate-400">Super-Admin Monitoring & Access Control</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={onExit} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
              <ArrowLeft className="h-3.5 w-3.5" /> Store
            </button>
            <button onClick={handleLogout} className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex gap-2 rounded-xl border border-slate-200 bg-white p-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all ${
                  activeTab === tab.id ? "bg-red-500 text-white shadow-md shadow-red-500/30" : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === "overview" && <OverviewTab />}
        {activeTab === "users" && <DeveloperUsersTab devPassword={DEV_PASSWORD} />}
        {activeTab === "stuck" && <StuckSignupsTab devPassword={DEV_PASSWORD} />}
        {activeTab === "renters" && <RentersTab />}
        {activeTab === "payout" && <PayoutSettingsTab />}
        {activeTab === "logs" && <LogsTab />}
        {activeTab === "support" && <SupportTicketsTab showAllStores />}
      </main>
    </div>
  );
}

// ---- Overview Tab ----

function OverviewTab() {
  const [stats, setStats] = useState({ totalRenters: 0, activeRenters: 0, pendingRenters: 0, totalRevenue: 0, totalSales: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from("renters").select("*"),
      supabase.from("sales").select("final_price"),
    ]).then(([rentersRes, salesRes]) => {
      const renters = rentersRes.data ?? [];
      const sales = salesRes.data ?? [];
      setStats({
        totalRenters: renters.length,
        activeRenters: renters.filter((r: RenterRow) => r.access_granted).length,
        pendingRenters: renters.filter((r: RenterRow) => r.access_fee_paid && !r.access_granted).length,
        totalRevenue: sales.reduce((sum: number, s: { final_price: number }) => sum + s.final_price, 0),
        totalSales: sales.length,
      });
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-8 text-center text-sm text-slate-400">Loading...</div>;

  const cards = [
    { icon: Users, label: "Total Renters", value: String(stats.totalRenters), color: "bg-blue-50 text-blue-700 border-blue-100" },
    { icon: UserCheck, label: "Active (Granted)", value: String(stats.activeRenters), color: "bg-emerald-50 text-emerald-700 border-emerald-100" },
    { icon: UserX, label: "Pending Approval", value: String(stats.pendingRenters), color: "bg-amber-50 text-amber-700 border-amber-100" },
    { icon: DollarSign, label: "Platform Revenue", value: formatNaira(stats.totalRevenue), color: "bg-sky-50 text-sky-700 border-sky-100" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-2xl border p-5 ${c.color}`}>
              <Icon className="mb-2 h-6 w-6" />
              <p className="text-xs uppercase tracking-wide opacity-60">{c.label}</p>
              <p className="text-2xl font-extrabold">{c.value}</p>
            </div>
          );
        })}
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <h2 className="text-base font-bold text-slate-900">Platform Health</h2>
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between rounded-lg bg-emerald-50 p-3">
            <span className="text-sm font-medium text-emerald-700">Supabase Database</span>
            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" /> Connected</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-emerald-50 p-3">
            <span className="text-sm font-medium text-emerald-700">Automated Sales Agent</span>
            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" /> Operational</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-emerald-50 p-3">
            <span className="text-sm font-medium text-emerald-700">Paywall Gateway</span>
            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" /> Active</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---- Renters Management Tab ----

function RentersTab() {
  const [renters, setRenters] = useState<RenterRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRenters = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from("renters").select("*").order("created_at", { ascending: false });
    setRenters(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchRenters(); }, [fetchRenters]);

  const grantAccess = async (r: RenterRow) => {
    const { error } = await supabase.rpc("developer_grant_revoke_renter", {
      p_password: DEV_PASSWORD,
      p_renter_id: r.id,
      p_grant: true,
      p_reason: `Store: ${r.store_name}, Plan: ${r.subscription_plan}, Ref: ${r.payment_reference ?? "N/A"}`,
    });
    if (!error) fetchRenters();
  };

  const revokeAccess = async (r: RenterRow) => {
    const { error } = await supabase.rpc("developer_grant_revoke_renter", {
      p_password: DEV_PASSWORD,
      p_renter_id: r.id,
      p_grant: false,
      p_reason: `Store: ${r.store_name}`,
    });
    if (!error) fetchRenters();
  };

  const deleteRenter = async (r: RenterRow) => {
    const { error } = await supabase.rpc("developer_delete_renter", {
      p_password: DEV_PASSWORD,
      p_renter_id: r.id,
    });
    if (!error) fetchRenters();
  };

  if (loading) return <div className="p-8 text-center text-sm text-slate-400">Loading renters...</div>;

  const pendingRenters = renters.filter((r) => r.access_fee_paid && !r.access_granted);

  return (
    <div className="space-y-6">
      {/* Pending Approvals Badge */}
      {pendingRenters.length > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500">
            <BadgeCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-800">{pendingRenters.length} Pending Approval{pendingRenters.length > 1 ? "s" : ""}</p>
            <p className="text-xs text-amber-600">Review the renters below and verify their payments to grant access.</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Renter Management</h2>
            <p className="text-xs text-slate-400">{renters.length} total renters · {pendingRenters.length} pending</p>
          </div>
          <button onClick={fetchRenters} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">Refresh</button>
        </div>

        {renters.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">No renters registered yet. When someone pays the access fee, they'll appear here for approval.</div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Store</th>
                  <th className="px-4 py-3 text-left font-semibold">Plan</th>
                  <th className="px-4 py-3 text-left font-semibold">Fee Paid</th>
                  <th className="px-4 py-3 text-left font-semibold">Payment Ref</th>
                  <th className="px-4 py-3 text-left font-semibold">Access</th>
                  <th className="px-4 py-3 text-left font-semibold">Joined</th>
                  <th className="px-4 py-3 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {renters.map((r) => {
                  const planInfo = SUBSCRIPTION_PLANS.find((p) => p.id === r.subscription_plan);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <p className="text-xs font-bold text-slate-700">{r.store_name}</p>
                        <p className="text-[10px] text-slate-400">{r.email ?? "—"}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {planInfo ? `${planInfo.label} · ${formatNaira(planInfo.price)}` : r.subscription_plan ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.access_fee_paid ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400"}`}>
                          {r.access_fee_paid ? "Paid" : "Unpaid"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{r.payment_reference ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          r.verification_status === "active" ? "bg-emerald-100 text-emerald-700" :
                          r.verification_status === "pending_verification" ? "bg-amber-100 text-amber-700" :
                          r.verification_status === "rejected" ? "bg-red-100 text-red-700" :
                          r.access_granted ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                        }`}>
                          {r.verification_status === "active" ? "Active" :
                           r.verification_status === "pending_verification" ? "Pending" :
                           r.verification_status === "rejected" ? "Rejected" :
                           r.access_granted ? "Granted" : "Pending"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">{new Date(r.created_at).toLocaleDateString("en-NG", { month: "short", day: "numeric" })}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          {r.access_granted ? (
                            <button onClick={() => revokeAccess(r)} title="Revoke access" className="rounded-lg bg-amber-50 p-1.5 text-amber-600 hover:bg-amber-100">
                              <UserX className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button onClick={() => grantAccess(r)} title="Verify Payment & Grant Access" className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100">
                              <UserCheck className="h-3.5 w-3.5" /> Verify & Grant
                            </button>
                          )}
                          <button onClick={() => deleteRenter(r)} title="Delete renter" className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-100">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Payout Settings Tab ----

function PayoutSettingsTab() {
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("developer_payout_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }: { data: DeveloperPayoutRow | null }) => {
        if (data) {
          setBankName(data.bank_name ?? "");
          setAccountNumber(data.account_number ?? "");
          setAccountName(data.account_name ?? "");
        }
        setLoading(false);
      });
  }, []);

  const handleSave = async () => {
    setError("");
    if (!bankName.trim() || !accountNumber.trim() || !accountName.trim()) {
      setError("Please fill in all fields.");
      return;
    }
    setSaving(true);
    const { error: rpcError } = await supabase.rpc("developer_update_payout", {
      p_password: DEV_PASSWORD,
      p_bank_name: bankName.trim(),
      p_account_number: accountNumber.trim(),
      p_account_name: accountName.trim(),
    });
    setSaving(false);
    if (rpcError || rpcError === false) {
      setError("Could not save payout details. Please try again.");
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (loading) return <div className="p-8 text-center text-sm text-slate-400">Loading...</div>;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-5 flex items-center gap-2">
          <Building2 className="h-5 w-5 text-red-600" />
          <h2 className="text-base font-bold text-slate-900">Payout Settings</h2>
        </div>
        <p className="mb-5 text-xs text-slate-400">
          These are the bank account details that renters will see during subscription checkout. When a renter pays, they transfer the subscription fee directly to this account and submit their transaction reference for your verification.
        </p>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Bank Name</label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => { setBankName(e.target.value); if (error === "Please fill in all fields.") setError(""); }}
              placeholder="e.g. GTBank"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Account Number</label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => { setAccountNumber(e.target.value); if (error === "Please fill in all fields.") setError(""); }}
              placeholder="e.g. 0123456789"
              maxLength={11}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Account Name</label>
            <input
              type="text"
              value={accountName}
              onChange={(e) => { setAccountName(e.target.value); if (error === "Please fill in all fields.") setError(""); }}
              placeholder="e.g. Ikenna-Tech Solutions"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {error && <p className="flex items-center gap-1.5 text-xs text-red-500"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}

          <div className="flex items-center gap-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-red-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-50"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Payout Details"}
            </button>
            {saved && <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600"><Check className="h-4 w-4" /> Saved! Renters will now see your account details.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---- Activity Logs Tab ----

function LogsTab() {
  const [logs, setLogs] = useState<DeveloperLogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("developer_logs").select("*").order("created_at", { ascending: false }).limit(100).then(({ data }) => {
      setLogs(data ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-8 text-center text-sm text-slate-400">Loading logs...</div>;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
      <div className="border-b border-slate-100 p-4">
        <h2 className="text-base font-bold text-slate-900">Developer Activity Logs</h2>
        <p className="text-xs text-slate-400">All platform activity — access grants, revokes, payments, and more.</p>
      </div>
      <div className="max-h-[600px] overflow-y-auto">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">No activity logged yet.</div>
        ) : (
          <div className="divide-y divide-slate-50">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 p-4 hover:bg-slate-50/50">
                <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-slate-100">
                  <Activity className="h-3.5 w-3.5 text-slate-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-700">{log.action}</p>
                  {log.details && <p className="mt-0.5 text-xs text-slate-400">{log.details}</p>}
                  <p className="mt-0.5 text-[10px] text-slate-300">{new Date(log.created_at).toLocaleString("en-NG")}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
