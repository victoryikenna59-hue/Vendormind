import { useState, useEffect, useCallback } from "react";
import { Briefcase, Plus, Trash2, AlertCircle, Check, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { RenterPortfolioItemRow } from "@/lib/types";

export function PortfolioTab({ renterId }: { renterId: string }) {
  const [items, setItems] = useState<RenterPortfolioItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const { data, error } = await supabase
      .from("renter_portfolio_items")
      .select("*")
      .eq("renter_id", renterId)
      .order("created_at", { ascending: false });
    if (error) {
      setLoadError("Could not load your portfolio. Please refresh and try again.");
    } else {
      setItems((data ?? []) as RenterPortfolioItemRow[]);
    }
    setLoading(false);
  }, [renterId]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSaved(false);
    if (!title.trim()) {
      setFormError("Please enter a title for this piece of work.");
      return;
    }
    if (image.trim() && !/^https?:\/\//i.test(image.trim())) {
      setFormError("Photo link must start with http:// or https://");
      return;
    }

    setSaving(true);
    const { error } = await supabase.from("renter_portfolio_items").insert({
      renter_id: renterId,
      title: title.trim(),
      description: description.trim(),
      image: image.trim(),
    });
    setSaving(false);

    if (error) {
      setFormError("Could not save this item. Please try again.");
      return;
    }
    setTitle("");
    setDescription("");
    setImage("");
    setSaved(true);
    loadItems();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("renter_portfolio_items").delete().eq("id", id);
    if (error) {
      setLoadError("Could not delete this item. Please try again.");
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100";

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-5">
      <form onSubmit={handleAdd} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50 lg:col-span-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500">
            <Briefcase className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Add to Portfolio</h3>
            <p className="text-xs text-slate-400">Show customers the work you have done</p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Laptop motherboard repair" className={inputClass} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Description</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What was the problem and how did you fix it?" className={inputClass} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Photo Link (optional)</label>
          <input type="url" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." className={inputClass} />
        </div>

        {formError && (
          <p className="flex items-center gap-1.5 text-xs text-red-500"><AlertCircle className="h-3.5 w-3.5" />{formError}</p>
        )}
        {saved && !formError && (
          <p className="flex items-center gap-1.5 text-xs text-emerald-600"><Check className="h-3.5 w-3.5" />Added to your portfolio.</p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98] disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {saving ? "Saving..." : "Add Work"}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-3">
        {loadError && (
          <p className="flex items-center gap-1.5 rounded-xl bg-red-50 p-3 text-xs text-red-600"><AlertCircle className="h-3.5 w-3.5" />{loadError}</p>
        )}
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading portfolio...</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-600">No portfolio items yet</p>
            <p className="mt-1 text-xs text-slate-400">Add your repairs and past jobs so customers can see your skills.</p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              {item.image ? (
                <img src={item.image} alt={item.title} className="h-20 w-20 flex-shrink-0 rounded-xl object-cover" />
              ) : (
                <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50">
                  <Briefcase className="h-6 w-6 text-emerald-500" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-800">{item.title}</p>
                {item.description && <p className="mt-1 line-clamp-3 text-xs text-slate-500">{item.description}</p>}
              </div>
              <button
                onClick={() => handleDelete(item.id)}
                className="self-start rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                title="Delete this item"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
