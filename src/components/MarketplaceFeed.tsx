import { useState, useMemo } from "react";
import {
  Brain,
  Zap,
  Shield,
  Lock,
  Store,
  ArrowRight,
  Search,
  PackageOpen,
  ShoppingCart,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAllProducts, MarketplaceProduct } from "@/lib/useAllProducts";
import { formatNaira } from "@/data/products";

export function MarketplaceFeed() {
  const { products, loading } = useAllProducts();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(p.category));
    return ["All", ...Array.from(set).sort()];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.storeName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      const matchesCategory = category === "All" || p.category === category;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  const storeCount = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(p.renterId));
    return set.size;
  }, [products]);

  const visitStore = (storeSlug: string) => {
    window.location.hash = `#/store/${storeSlug}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-emerald-50/30">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-500/30">
                  <Brain className="h-5 w-5 text-white" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                </span>
              </div>
              <div>
                <h1 className="text-base font-extrabold leading-tight text-slate-900 sm:text-lg">
                  VendorMind
                </h1>
                <p className="text-[11px] font-medium text-emerald-600">AI-Powered Marketplace</p>
              </div>
            </div>

            <div className="flex items-center gap-3 md:gap-5">
              <div className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 md:flex">
                <Zap className="h-4 w-4 text-amber-500" />
                AI Negotiation
              </div>
              <div className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 md:flex">
                <Shield className="h-4 w-4 text-blue-500" />
                Secure Payments
              </div>

              <button
                onClick={() => { window.location.hash = "#/admin"; }}
                className="flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-slate-800"
                title="Store Admin Access"
              >
                <Lock className="h-3 w-3" />
                <span className="hidden sm:inline">Admin</span>
              </button>

              <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 md:flex">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span className="text-xs font-semibold text-emerald-700">
                  {storeCount} {storeCount === 1 ? "Store" : "Stores"} · {products.length} Products
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <div className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-900">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.15),transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              One Marketplace. Every Store. AI-Powered Deals.
            </h2>
            <p className="mt-3 text-sm text-slate-300 sm:text-base">
              Browse products from all our AI-powered stores in one place. Click any product to visit
              the seller's store, chat with their AI agent, and negotiate the best price — 24/7.
            </p>
          </div>
        </div>
      </div>

      {/* Main */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Search + filters */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or stores..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 shadow-sm outline-none transition-all focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          {categories.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`flex-shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                    category === cat
                      ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product grid */}
        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">Loading products from all stores...</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center">
            <PackageOpen className="mx-auto mb-4 h-12 w-12 text-slate-300" />
            <p className="text-base font-semibold text-slate-600">
              {products.length === 0 ? "No products available yet" : "No products match your search"}
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {products.length === 0
                ? "Stores are setting up their catalogs. Check back soon!"
                : "Try a different search term or category."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((product) => (
              <button
                key={product.id}
                onClick={() => visitStore(product.storeSlug)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-all hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-100"
              >
                {/* Image */}
                <div className="relative aspect-square overflow-hidden bg-slate-100">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <ShoppingCart className="h-10 w-10 text-slate-300" />
                    </div>
                  )}
                  <div className="absolute top-2 left-2 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700 backdrop-blur-sm">
                    {product.category}
                  </div>
                  {product.stock <= 5 && product.stock > 0 && (
                    <div className="absolute top-2 right-2 rounded-full bg-amber-500/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                      Only {product.stock} left
                    </div>
                  )}
                  {product.stock === 0 && (
                    <div className="absolute top-2 right-2 rounded-full bg-red-500/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                      Out of stock
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex flex-1 flex-col p-4">
                  {/* Store badge */}
                  <div className="mb-2 flex items-center gap-1.5">
                    <Store className="h-3 w-3 flex-shrink-0 text-emerald-500" />
                    <span className="truncate text-[11px] font-semibold text-emerald-600">{product.storeName}</span>
                  </div>

                  <h4 className="text-sm font-bold leading-snug text-slate-800">{product.name}</h4>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{product.description}</p>

                  {/* Price */}
                  <div className="mt-auto pt-3">
                    <p className="text-lg font-extrabold text-emerald-600">{formatNaira(product.price)}</p>
                    <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-slate-900 transition-all group-hover:gap-2">
                      Visit Store
                      <ArrowRight className="h-3.5 w-3.5 text-emerald-500" />
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        <footer className="mt-12 border-t border-slate-200 pt-6 pb-4 text-center">
          <p className="text-xs text-slate-400">
            VendorMind · Powered by intelligent automation · Payments secured by Paystack
          </p>
        </footer>
      </main>
    </div>
  );
}
