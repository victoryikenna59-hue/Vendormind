import { useEffect, useState } from "react";
import { Briefcase } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { RenterPortfolioItemRow } from "@/lib/types";

export function StorefrontPortfolio({ renterId }: { renterId: string }) {
  const [items, setItems] = useState<RenterPortfolioItemRow[]>([]);

  useEffect(() => {
    let active = true;
    supabase
      .from("renter_portfolio_items")
      .select("*")
      .eq("renter_id", renterId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (active && !error && Array.isArray(data)) setItems(data as RenterPortfolioItemRow[]);
      });
    return () => {
      active = false;
    };
  }, [renterId]);

  if (items.length === 0) return null;

  return (
    <section className="mt-8">
      <div className="mb-4 flex items-center gap-2">
        <Briefcase className="h-5 w-5 text-emerald-600" />
        <h3 className="text-lg font-extrabold tracking-tight text-slate-900">Our Work</h3>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
            {item.image ? (
              <img src={item.image} alt={item.title} className="h-40 w-full object-cover" />
            ) : (
              <div className="flex h-40 w-full items-center justify-center bg-emerald-50">
                <Briefcase className="h-8 w-8 text-emerald-400" />
              </div>
            )}
            <div className="p-4">
              <p className="text-sm font-bold text-slate-800">{item.title}</p>
              {item.description && <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.description}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
