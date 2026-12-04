import { useState, useEffect, useCallback } from "react";
import {
  Brain,
  Lock,
  LogOut,
  MessageSquare,
  BarChart3,
  Settings,
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Percent,
  Power,
  Save,
  ArrowLeft,
  Check,
  AlertCircle,
  LifeBuoy,
  CreditCard,
  Bell,
  Store,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ChatLogRow, SaleRow, SystemSettingsRow } from "@/lib/types";
import { formatNaira } from "@/data/products";
import { SupportTicketsTab } from "@/components/SupportTicketsTab";

type Tab = "chatLogs" | "analytics" | "rules" | "support";

export function AdminDashboard({ onExit }: { onExit: () => void }) {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [storedPassword, setStoredPassword] = useState("admin123");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("chatLogs");

  useEffect(() => {
    const session = sessionStorage.getItem("vendormind_admin");
    if (session === "true") setAuthed(true);
    supabase
      .from("system_settings")
      .select("admin_password")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.admin_password) setStoredPassword(data.admin_password);
        setLoading(false);
      });
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === storedPassword) {
      setAuthed(true);
      sessionStorage.setItem("vendormind_admin", "true");
      setLoginError("");
    } else {
      setLoginError("Incorrect password. Please try again.");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("vendormind_admin");
    setAuthed(false);
    setPassword("");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900">
        <div className="animate-pulse text-emerald-400">Loading...</div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-4">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-500/30">
              <Brain className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-extrabold text-white">VendorMind Admin</h1>
            <p className="mt-1 text-sm text-slate-400">Enter your password to access the dashboard</p>
          </div>

          <form onSubmit={handleLogin} className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
            <div className="mb-4">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                Admin Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-600 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none transition-all placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              {loginError && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {loginError}
                </p>
              )}
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98]"
            >
              Login to Dashboard
            </button>
            <button
              type="button"
              onClick={onExit}
              className="mt-3 w-full text-center text-xs text-slate-400 transition-colors hover:text-slate-200"
            >
              ← Back to store
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500">
            Default password: admin123
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-emerald-50/30">
      {/* Admin header */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900">VendorMind · Admin</h1>
              <p className="text-[11px] text-slate-400">Dashboard & Controls</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onExit}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Store
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="mb-6 flex gap-2 rounded-xl border border-slate-200 bg-white p-1.5">
          {([
            { id: "chatLogs", label: "Chat Logs", icon: MessageSquare },
            { id: "analytics", label: "Sales Analytics", icon: BarChart3 },
            { id: "rules", label: "Admin Settings", icon: Settings },
            { id: "support", label: "Support Tickets", icon: LifeBuoy },
          ] as { id: Tab; label: string; icon: typeof MessageSquare }[]).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all ${
                  activeTab === tab.id
                    ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === "chatLogs" && <ChatLogsTab />}
        {activeTab === "analytics" && <AnalyticsTab adminPassword={storedPassword} />}
        {activeTab === "rules" && <RulesTab adminPassword={storedPassword} />}
        {activeTab === "support" && <SupportTicketsTab showAllStores />}
      </main>
    </div>
  );
}

// ---- Chat Logs Tab ----

function ChatLogsTab() {
  const [logs, setLogs] = useState<ChatLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSession, setFilterSession] = useState<string>("all");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("chat_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) console.error("Failed to load chat logs", error);
    setLogs(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const sessions = [...new Set(logs.map((l) => l.session_id))];
  const filtered = filterSession === "all" ? logs : logs.filter((l) => l.session_id === filterSession);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Live Chat Logs</h2>
          <p className="text-xs text-slate-400">{logs.length} messages across {sessions.length} sessions</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filterSession}
            onChange={(e) => setFilterSession(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 outline-none focus:border-emerald-400"
          >
            <option value="all">All Sessions</option>
            {sessions.map((s) => (
              <option key={s} value={s}>{s.slice(0, 16)}</option>
            ))}
          </select>
          <button
            onClick={fetchLogs}
            className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-slate-800"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="max-h-[600px] overflow-y-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading chat logs...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No conversations yet. Customer chats will appear here in real time.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Session</th>
                <th className="px-4 py-3 text-left font-semibold">Role</th>
                <th className="px-4 py-3 text-left font-semibold">Message</th>
                <th className="px-4 py-3 text-left font-semibold">Product</th>
                <th className="px-4 py-3 text-right font-semibold">Final Price</th>
                <th className="px-4 py-3 text-right font-semibold">Discount</th>
                <th className="px-4 py-3 text-left font-semibold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3 text-xs text-slate-400">{log.session_id.slice(0, 12)}...</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        log.role === "user"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {log.role === "user" ? "Customer" : "AI Agent"}
                    </span>
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    <p className="truncate text-xs text-slate-600">{log.message}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{log.product_name ?? "—"}</td>
                  <td className="px-4 py-3 text-right text-xs font-bold text-emerald-600">
                    {log.final_price != null ? formatNaira(log.final_price) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-medium text-slate-500">
                    {log.discount_percent != null ? `${log.discount_percent}%` : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">
                    {new Date(log.created_at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ---- Analytics Tab ----

function AnalyticsTab({ adminPassword }: { adminPassword: string }) {
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [userMessageCount, setUserMessageCount] = useState(0);
  const [agentActive, setAgentActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    const [salesRes, logsRes, settingsRes] = await Promise.all([
      supabase.from("sales").select("*").order("created_at", { ascending: false }),
      supabase.from("chat_logs").select("role"),
      supabase.from("system_settings").select("agent_active").eq("id", 1).maybeSingle(),
    ]);
    const logs = logsRes.data ?? [];
    setSales(salesRes.data ?? []);
    setUserMessageCount(logs.filter((l: { role: string }) => l.role === "user").length);
    setAgentActive(settingsRes.data?.agent_active ?? true);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const totalRevenue = sales.reduce((sum, s) => sum + s.final_price, 0);
  const totalSaved = sales.reduce((sum, s) => sum + (s.original_price - s.final_price), 0);
  const conversionRate = userMessageCount > 0 ? ((sales.length / userMessageCount) * 100).toFixed(1) : "0.0";

  const handleToggleAgent = async () => {
    setToggling(true);
    const { error } = await supabase.rpc("admin_update_settings", {
      p_admin_password: adminPassword,
      p_agent_active: !agentActive,
    });
    if (error) {
      console.error("Failed to toggle agent", error);
    } else {
      setAgentActive(!agentActive);
    }
    setToggling(false);
  };

  const statCards = [
    {
      icon: DollarSign,
      label: "Total Revenue",
      value: formatNaira(totalRevenue),
      color: "emerald",
    },
    {
      icon: Percent,
      label: "Conversion Rate",
      value: `${conversionRate}%`,
      subtext: `${sales.length} sales / ${userMessageCount} customer messages`,
      color: "blue",
    },
    {
      icon: ShoppingBag,
      label: "Total Sales",
      value: String(sales.length),
      color: "amber",
    },
    {
      icon: TrendingUp,
      label: "Total Discount Given",
      value: formatNaira(totalSaved),
      color: "sky",
    },
  ];

  const colorMap: Record<string, { bg: string; text: string; border: string; iconBg: string }> = {
    emerald: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-100", iconBg: "bg-emerald-500" },
    blue: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-100", iconBg: "bg-blue-500" },
    amber: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-100", iconBg: "bg-amber-500" },
    sky: { bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-100", iconBg: "bg-sky-500" },
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-400">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const colors = colorMap[card.color];
          const Icon = card.icon;
          return (
            <div key={card.label} className={`rounded-2xl border ${colors.border} ${colors.bg} p-5`}>
              <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${colors.iconBg}`}>
                <Icon className="h-5 w-5 text-white" />
              </div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{card.label}</p>
              <p className={`mt-1 text-2xl font-extrabold ${colors.text}`}>{card.value}</p>
              {card.subtext && <p className="mt-1 text-xs text-slate-400">{card.subtext}</p>}
            </div>
          );
        })}
      </div>

      {/* Agent toggle */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/50">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${agentActive ? "bg-emerald-500" : "bg-slate-400"}`}>
            <Power className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Active Agent Status</h3>
            <p className="text-xs text-slate-400">
              {agentActive ? "Agent is online and accepting customer chats" : "Agent is offline — no new chats accepted"}
            </p>
          </div>
        </div>
        <button
          onClick={handleToggleAgent}
          disabled={toggling}
          className={`relative h-8 w-14 rounded-full transition-colors ${agentActive ? "bg-emerald-500" : "bg-slate-300"} disabled:opacity-50`}
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-md transition-transform ${
              agentActive ? "translate-x-7" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* Recent sales table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
        <div className="border-b border-slate-100 p-4">
          <h2 className="text-base font-bold text-slate-900">Recent Sales</h2>
          <p className="text-xs text-slate-400">All closed deals with negotiated prices</p>
        </div>
        <div className="max-h-[400px] overflow-y-auto">
          {sales.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No sales recorded yet. When customers close deals with the AI agent, they'll appear here.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Product</th>
                  <th className="px-4 py-3 text-right font-semibold">Original Price</th>
                  <th className="px-4 py-3 text-right font-semibold">Discount</th>
                  <th className="px-4 py-3 text-right font-semibold">Final Price</th>
                  <th className="px-4 py-3 text-left font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">{sale.product_name}</td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500">{formatNaira(sale.original_price)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {sale.discount_percent}% off
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-emerald-600">{formatNaira(sale.final_price)}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {new Date(sale.created_at).toLocaleDateString("en-NG", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Admin Settings Tab ----

function RulesTab({ adminPassword: storedPassword }: { adminPassword: string }) {
  const [settings, setSettings] = useState<SystemSettingsRow | null>(null);
  const [maxDiscount, setMaxDiscount] = useState(10);
  const [adminPassword, setAdminPassword] = useState("");
  const [agentActive, setAgentActive] = useState(true);
  const [notifyNewTickets, setNotifyNewTickets] = useState(true);
  const [notifyNewSales, setNotifyNewSales] = useState(true);
  const [paymentGateway, setPaymentGateway] = useState("paystack");
  const [paymentEmail, setPaymentEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    supabase
      .from("system_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data, error: loadError }) => {
        if (loadError) {
          setLoadState("error");
          return;
        }
        setSettings(data ?? null);
        setMaxDiscount(data?.max_discount_percent ?? 10);
        setAgentActive(data?.agent_active ?? true);
        setLoadState("ready");
      });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSaved(false);

    if (maxDiscount < 0 || maxDiscount > 50) {
      setError("Discount limit must be between 0% and 50%.");
      setSaving(false);
      return;
    }

    const { error: updateError } = await supabase
      .rpc("admin_update_settings", {
        p_admin_password: storedPassword,
        p_max_discount_percent: maxDiscount,
        p_agent_active: agentActive,
        p_new_admin_password: adminPassword.trim() || null,
      });

    if (updateError) {
      setError("Could not save settings. Please try again.");
    } else {
      setSaved(true);
      setAdminPassword("");
      setSettings((prev) => prev ? { ...prev, max_discount_percent: maxDiscount, agent_active: agentActive } : prev);
      setTimeout(() => setSaved(false), 3000);
    }
    setSaving(false);
  };

  if (loadState === "loading") {
    return <div className="p-8 text-center text-sm text-slate-400">Loading settings...</div>;
  }

  if (loadState === "error") {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <AlertCircle className="mx-auto mb-2 h-6 w-6 text-red-500" />
        <p className="text-sm font-semibold text-red-700">Could not load admin settings.</p>
        <p className="mt-1 text-xs text-red-500">Refresh the page to try again.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Section 1: Store Details */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500">
            <Store className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Store Details</h3>
            <p className="text-xs text-slate-400">Core platform information and agent status</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
            <div>
              <p className="text-xs font-semibold text-slate-700">Platform Name</p>
              <p className="text-[10px] text-slate-400">Displayed across all storefronts and dashboards</p>
            </div>
            <span className="text-sm font-bold text-slate-800">VendorMind</span>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
            <div>
              <p className="text-xs font-semibold text-slate-700">Automated Sales Agent</p>
              <p className="text-[10px] text-slate-400">Toggle the AI agent on or off across all stores</p>
            </div>
            <button
              onClick={() => setAgentActive(!agentActive)}
              className={`relative h-8 w-14 rounded-full transition-colors ${agentActive ? "bg-emerald-500" : "bg-slate-300"}`}
            >
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-md transition-transform ${agentActive ? "translate-x-7" : "translate-x-1"}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Section 2: Payment Gateway */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500">
            <CreditCard className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Payment Gateway</h3>
            <p className="text-xs text-slate-400">Default payment processor for the platform</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">Default Gateway</label>
            <div className="grid grid-cols-3 gap-2">
              {(["paystack", "flutterwave", "bank_transfer"] as const).map((method) => (
                <button
                  key={method}
                  onClick={() => setPaymentGateway(method)}
                  className={`rounded-lg border-2 py-2 text-xs font-semibold capitalize transition-all ${
                    paymentGateway === method ? "border-emerald-400 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500 hover:border-slate-300"
                  }`}
                >
                  {method.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          {(paymentGateway === "paystack" || paymentGateway === "flutterwave") && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Platform Payment Email / Account ID</label>
              <input
                type="text"
                value={paymentEmail}
                onChange={(e) => setPaymentEmail(e.target.value)}
                placeholder="platform@email.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
              <p className="mt-1 text-[10px] text-slate-400">Used as the default gateway for new stores. Individual store owners can configure their own gateway in their dashboard.</p>
            </div>
          )}
        </div>
      </div>

      {/* Section 3: Discount Rules */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500">
            <Percent className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Discount Rules</h3>
            <p className="text-xs text-slate-400">Maximum discount the AI agent can offer on any product</p>
          </div>
        </div>

        <div className="mb-4">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Max Discount (%)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min={0}
              max={50}
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(parseInt(e.target.value) || 0)}
              className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
            <span className="text-sm text-slate-400">%</span>
            <div className="ml-auto flex items-center gap-2">
              {[5, 10, 15, 20].map((val) => (
                <button
                  key={val}
                  onClick={() => setMaxDiscount(val)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    maxDiscount === val
                      ? "bg-emerald-500 text-white"
                      : "border border-slate-200 text-slate-500 hover:border-emerald-300 hover:text-emerald-600"
                  }`}
                >
                  {val}%
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          Current limit: <strong className="text-slate-700">{settings?.max_discount_percent ?? 10}%</strong> —
          The AI agent will counter-offer up to this percentage during price negotiations.
        </div>
      </div>

      {/* Section 4: Notification Preferences */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500">
            <Bell className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Notification Preferences</h3>
            <p className="text-xs text-slate-400">Choose which events trigger email alerts</p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
            <div>
              <p className="text-xs font-semibold text-slate-700">New Support Tickets</p>
              <p className="text-[10px] text-slate-400">Email alert when a customer submits an issue</p>
            </div>
            <button
              onClick={() => setNotifyNewTickets(!notifyNewTickets)}
              className={`relative h-8 w-14 rounded-full transition-colors ${notifyNewTickets ? "bg-emerald-500" : "bg-slate-300"}`}
            >
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-md transition-transform ${notifyNewTickets ? "translate-x-7" : "translate-x-1"}`} />
            </button>
          </label>

          <label className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
            <div>
              <p className="text-xs font-semibold text-slate-700">New Sales</p>
              <p className="text-[10px] text-slate-400">Email alert when a customer completes a purchase</p>
            </div>
            <button
              onClick={() => setNotifyNewSales(!notifyNewSales)}
              className={`relative h-8 w-14 rounded-full transition-colors ${notifyNewSales ? "bg-emerald-500" : "bg-slate-300"}`}
            >
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-md transition-transform ${notifyNewSales ? "translate-x-7" : "translate-x-1"}`} />
            </button>
          </label>
        </div>
      </div>

      {/* Admin password */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-700">
            <Lock className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Admin Password</h3>
            <p className="text-xs text-slate-400">Change the password used to access this dashboard</p>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">
            New Password (leave blank to keep current)
          </label>
          <input
            type="password"
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            placeholder="Enter new password..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </div>

      {/* Save button + status */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Changes"}
        </button>
        {saved && (
          <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600">
            <Check className="h-4 w-4" />
            Settings saved successfully!
          </p>
        )}
        {error && (
          <p className="flex items-center gap-1.5 text-sm font-medium text-red-500">
            <AlertCircle className="h-4 w-4" />
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
