import { useEffect, useState, useCallback } from "react";
import { Activity, ShoppingBag, TrendingUp, Bot } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { formatNaira } from "@/data/products";

interface StatsData {
  agentActive: boolean;
  salesCount: number;
  revenue: number;
}

const colorMap: Record<string, { bg: string; text: string; border: string; iconBg: string }> = {
  emerald: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-100",
    iconBg: "bg-emerald-500",
  },
  blue: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-100",
    iconBg: "bg-blue-500",
  },
  amber: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-100",
    iconBg: "bg-amber-500",
  },
  sky: {
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-100",
    iconBg: "bg-sky-500",
  },
};

export function StatsBar() {
  const [stats, setStats] = useState<StatsData>({
    agentActive: true,
    salesCount: 38,
    revenue: 1450000,
  });

  const fetchStats = useCallback(async () => {
    const [salesRes, settingsRes] = await Promise.all([
      supabase.from("sales").select("final_price"),
      supabase.from("system_settings").select("agent_active").eq("id", 1).maybeSingle(),
    ]);

    const sales = salesRes.data ?? [];
    const revenue = sales.reduce((sum, s: { final_price: number }) => sum + s.final_price, 0);

    setStats({
      agentActive: settingsRes.data?.agent_active ?? true,
      salesCount: sales.length,
      revenue,
    });
  }, []);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const items = [
    {
      icon: Bot,
      label: "Agent Status",
      value: stats.agentActive ? "24/7 Active" : "Offline",
      subtext: stats.agentActive ? "Always online" : "Disabled by admin",
      color: "emerald",
    },
    {
      icon: ShoppingBag,
      label: "Sales Closed",
      value: String(stats.salesCount),
      subtext: "Via AI agent",
      color: "blue",
    },
    {
      icon: TrendingUp,
      label: "Revenue Generated",
      value: formatNaira(stats.revenue),
      subtext: "Total from deals",
      color: "amber",
    },
    {
      icon: Activity,
      label: "Response Time",
      value: "< 1 sec",
      subtext: "Average reply",
      color: "sky",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-200/50 lg:grid-cols-4">
      {items.map((stat) => {
        const colors = colorMap[stat.color];
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className={`flex items-center gap-3 rounded-xl ${colors.bg} border ${colors.border} p-3`}
          >
            <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${colors.iconBg}`}>
              <Icon className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{stat.label}</p>
              <p className={`text-base font-extrabold leading-tight ${colors.text}`}>{stat.value}</p>
              <p className="truncate text-[10px] text-slate-400">{stat.subtext}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
