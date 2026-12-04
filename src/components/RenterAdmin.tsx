import { useState, useEffect, useCallback } from "react";
import {
  Brain,
  Lock,
  LogOut,
  ArrowLeft,
  Check,
  AlertCircle,
  Package,
  Briefcase,
  Gift,
  CreditCard,
  Share2,
  MessageSquare,
  BarChart3,
  Power,
  Plus,
  Trash2,
  Edit3,
  X,
  Save,
  Store,
  Upload,
  Image as ImageIcon,
  Loader2,
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Link as LinkIcon,
  Settings,
  MapPin,
  Phone,
  Mail,
  User as UserIcon,
  Percent,
  Tag,
  LifeBuoy,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  RenterRow,
  RenterProductRow,
  RenterPaymentSettingsRow,
  BUSINESS_CATEGORIES,
  RenterSocialLinkRow,
  SaleRow,
} from "@/lib/types";
import { formatNaira } from "@/data/products";
import { SupportTicketsTab } from "@/components/SupportTicketsTab";
import { PortfolioTab } from "@/components/PortfolioTab";
import { ShowMeAround, hasSeenTour, tourStorageKey, type TourStep } from "@/components/ShowMeAround";

type Tab = "products" | "payments" | "social" | "chatLogs" | "analytics" | "discounts" | "profile" | "portfolio" | "support";

interface RenterAdminProps {
  renterId: string;
  onExit: () => void;
}

export function RenterAdmin({ renterId, onExit }: RenterAdminProps) {
  const [renter, setRenter] = useState<RenterRow | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("products");
  const [showPasswordSetup, setShowPasswordSetup] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    supabase
      .from("renters")
      .select("*")
      .eq("id", renterId)
      .maybeSingle()
      .then(({ data }) => {
        setRenter(data);
        if (data && !data.password) {
          setShowPasswordSetup(true);
        }
      });
  }, [renterId]);

  const handleSetPassword = async () => {
    setPasswordError("");
    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }
    setSavingPassword(true);

    // Check for duplicate password across all renters
    const { data: existing } = await supabase
      .from("renters")
      .select("id")
      .eq("password", newPassword)
      .neq("id", renterId)
      .maybeSingle();
    if (existing) {
      setPasswordError("This password is already in use by another store. Please choose a different password.");
      setSavingPassword(false);
      return;
    }

    const { error } = await supabase
      .from("renters")
      .update({ password: newPassword, updated_at: new Date().toISOString() })
      .eq("id", renterId);
    if (error) {
      if (error.code === "23505") {
        setPasswordError("This password is already in use by another store. Please choose a different password.");
      } else {
        setPasswordError("Could not save password. Please try again.");
      }
    } else {
      setRenter((prev) => prev ? { ...prev, password: newPassword } : prev);
      setShowPasswordSetup(false);
      setNewPassword("");
      setConfirmPassword("");
    }
    setSavingPassword(false);
  };

  if (!renter) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-100"><p className="text-sm text-slate-400">Loading...</p></div>;
  }

  if (showPasswordSetup) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-4">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-500/30">
              <Brain className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-extrabold text-white">Set Up Your Password</h1>
            <p className="mt-1 text-sm text-slate-400">
              Welcome, {renter.store_name}! Create your unique admin password to secure your dashboard.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
            <div className="mb-4">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  autoFocus
                  className="w-full rounded-xl border border-slate-600 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
            <div className="mb-4">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl border border-slate-600 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
            {passwordError && (
              <p className="mb-3 flex items-center gap-1.5 text-xs text-red-400"><AlertCircle className="h-3.5 w-3.5" />{passwordError}</p>
            )}
            <button
              onClick={handleSetPassword}
              disabled={savingPassword}
              className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-50"
            >
              {savingPassword ? "Saving..." : "Create My Password"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!renter.access_granted) {
    const isPending = renter.verification_status === "pending_verification" || (!renter.verification_status && renter.access_fee_paid);
    const isRejected = renter.verification_status === "rejected";
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-4">
        <div className="max-w-md text-center">
          <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl ${isRejected ? "bg-red-500/20" : "bg-amber-500/20"}`}>
            <AlertCircle className={`h-8 w-8 ${isRejected ? "text-red-400" : "text-amber-400"}`} />
          </div>
          <h1 className="text-xl font-bold text-white">
            {isRejected ? "Payment Verification Rejected" : "Awaiting Payment Verification"}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {isRejected
              ? "Your payment could not be verified. Please contact the developer to resolve this, or submit a new payment."
              : "Your bank transfer has been submitted. The developer (Ikenna-Tech) is verifying your payment and will grant you access shortly. Please check back in a few minutes."}
          </p>
          {renter.payment_reference && (
            <p className="mt-3 rounded-lg bg-slate-800/60 px-4 py-2 text-xs text-slate-300">
              Your reference: <span className="font-mono font-bold text-slate-100">{renter.payment_reference}</span>
            </p>
          )}
          <button
            onClick={() => { sessionStorage.removeItem("vendormind_renter_id"); onExit(); }}
            className="mt-6 rounded-lg border border-slate-600 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Back to Store
          </button>
        </div>
      </div>
    );
  }

  return (
    <RenterDashboard renter={renter} activeTab={activeTab} setActiveTab={setActiveTab} onExit={onExit} renterId={renterId} onRenterUpdate={setRenter} />
  );
}

// ---- Main Renter Dashboard ----

const RENTER_TOUR: TourStep[] = [
  {
    title: "Welcome to your dashboard",
    body: "This is your store's control center. Everything you need to run your business lives here.",
    icon: Package,
  },
  {
    title: "Add your products",
    body: "The Products tab lets you add items, set prices and stock, and decide what your AI agent can sell.",
    icon: Package,
  },
  {
    title: "Set up discounts",
    body: "Create discount rules so your AI agent can offer the right deals to the right customers.",
    icon: Percent,
  },
  {
    title: "Show off your work",
    body: "Use Portfolio to showcase past jobs and skills, and Profile Settings to update your address and category.",
    icon: Briefcase,
  },
  {
    title: "Keep your store running",
    body: "Your free trial countdown appears at the top. Subscribe from here when you are ready to keep selling.",
    icon: Settings,
  },
];

function RenterDashboard({
  renter,
  activeTab,
  setActiveTab,
  onExit,
  renterId,
  onRenterUpdate,
}: {
  renter: RenterRow;
  activeTab: Tab;
  setActiveTab: (t: Tab) => void;
  onExit: () => void;
  renterId: string;
  onRenterUpdate: (r: RenterRow | null) => void;
}) {
  const [showTour, setShowTour] = useState(
    () => !hasSeenTour(tourStorageKey("renter", renterId)),
  );

  const handleLogout = () => {
    sessionStorage.removeItem("vendormind_renter_id");
    onExit();
  };

  const tabs: { id: Tab; label: string; icon: typeof Package }[] = [
    { id: "products", label: "Products", icon: Package },
    { id: "payments", label: "Payment Gateway", icon: CreditCard },
    { id: "social", label: "Social Media", icon: Share2 },
    { id: "chatLogs", label: "Chat Logs", icon: MessageSquare },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "discounts", label: "Discounts", icon: Percent },
    { id: "portfolio", label: "Portfolio", icon: Briefcase },
    { id: "profile", label: "Profile Settings", icon: Settings },
    { id: "support", label: "Support Tickets", icon: LifeBuoy },
  ];

  const trialDaysLeft = renter.trial_ends_at && !renter.access_fee_paid
    ? Math.ceil((new Date(renter.trial_ends_at).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-emerald-50/30">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900">{renter.store_name}</h1>
              <p className="text-[11px] text-slate-400">Renter Admin Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowTour(true)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Show Me Around
            </button>
            {renter.store_slug && (
              <button
                onClick={() => { window.location.hash = `#/store/${renter.store_slug}`; }}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-emerald-600"
              >
                <Store className="h-3.5 w-3.5" /> View My Store
              </button>
            )}
            <button onClick={onExit} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
              <ArrowLeft className="h-3.5 w-3.5" /> All Stores
            </button>
            <button onClick={handleLogout} className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {trialDaysLeft !== null && (
          <div className={`mb-6 flex items-center gap-3 rounded-xl border p-4 ${trialDaysLeft > 0 ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
            <Gift className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm font-semibold">
              {trialDaysLeft > 0
                ? `Free trial: ${trialDaysLeft} ${trialDaysLeft === 1 ? "day" : "days"} left. Subscribe before it ends to keep your store running.`
                : "Your free trial has ended. Contact the platform developer to subscribe to a plan."}
            </p>
          </div>
        )}
        <div className="mb-6 flex gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all ${
                  activeTab === tab.id ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30" : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === "products" && <ProductsTab renterId={renterId} />}
        {activeTab === "payments" && <PaymentSettingsTab renterId={renterId} />}
        {activeTab === "social" && <SocialLinksTab renterId={renterId} />}
        {activeTab === "chatLogs" && <RenterChatLogsTab />}
        {activeTab === "analytics" && <RenterAnalyticsTab />}
        {activeTab === "discounts" && <DiscountRulesTab renter={renter} renterId={renterId} onRenterUpdate={onRenterUpdate} />}
        {activeTab === "portfolio" && <PortfolioTab renterId={renterId} />}
        {activeTab === "profile" && <ProfileSettingsTab renter={renter} renterId={renterId} onRenterUpdate={onRenterUpdate} />}
        {activeTab === "support" && <SupportTicketsTab renterId={renterId} />}
      </main>

      {showTour && (
        <ShowMeAround
          steps={RENTER_TOUR}
          storageKey={tourStorageKey("renter", renterId)}
          onClose={() => setShowTour(false)}
        />
      )}
    </div>
  );
}

// ---- Products Tab ----

function ProductsTab({ renterId }: { renterId: string }) {
  const [products, setProducts] = useState<RenterProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<RenterProductRow | null>(null);
  const [form, setForm] = useState({ name: "", price: 0, category: "General", image: "", description: "", specs: "", stock: 1 });
  const [uploading, setUploading] = useState(false);

  const uploadImage = async (file: File): Promise<string | null> => {
    const ext = file.name.split(".").pop() ?? "jpg";
    const fileName = `${renterId}/${Date.now()}.${ext}`;
    setUploading(true);
    const { error } = await supabase.storage
      .from("product-images")
      .upload(fileName, file, { cacheControl: "3600", upsert: false });
    setUploading(false);
    if (error) return null;
    const { data } = supabase.storage.from("product-images").getPublicUrl(fileName);
    return data.publicUrl;
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from("renter_products").select("*").eq("renter_id", renterId).order("created_at", { ascending: false });
    setProducts(data ?? []);
    setLoading(false);
    window.dispatchEvent(new CustomEvent("vendormind:products-changed"));
  }, [renterId]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", price: 0, category: "General", image: "", description: "", specs: "", stock: 1 });
    setShowForm(true);
  };

  const openEdit = (p: RenterProductRow) => {
    setEditing(p);
    setForm({ name: p.name, price: p.price, category: p.category, image: p.image, description: p.description, specs: p.specs.join(", "), stock: p.stock });
    setShowForm(true);
  };

  const handleSave = async () => {
    const specs = form.specs.split(",").map((s) => s.trim()).filter(Boolean);
    if (editing) {
      await supabase.from("renter_products").update({
        name: form.name, price: form.price, category: form.category, image: form.image,
        description: form.description, specs, stock: form.stock, updated_at: new Date().toISOString(),
      }).eq("id", editing.id);
    } else {
      await supabase.from("renter_products").insert({
        renter_id: renterId, name: form.name, price: form.price, category: form.category,
        image: form.image, description: form.description, specs, stock: form.stock,
      });
    }
    setShowForm(false);
    fetchProducts();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("renter_products").delete().eq("id", id);
    fetchProducts();
  };

  const toggleActive = async (p: RenterProductRow) => {
    await supabase.from("renter_products").update({ active: !p.active }).eq("id", p.id);
    fetchProducts();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">My Products</h2>
          <p className="text-xs text-slate-400">{products.length} products in your catalog</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-emerald-600 active:scale-95">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-400">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <p className="text-sm font-medium text-slate-500">No products yet</p>
          <p className="mt-1 text-xs text-slate-400">Add your first product to start selling.</p>
          <button onClick={openAdd} className="mt-4 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600">
            Add Your First Product
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p.id} className={`rounded-xl border bg-white p-4 ${p.active ? "border-slate-200" : "border-slate-200 opacity-60"}`}>
              {p.image && <img src={p.image} alt={p.name} className="mb-3 h-28 w-full rounded-lg object-cover" />}
              <h4 className="text-sm font-bold text-slate-800">{p.name}</h4>
              <p className="text-xs text-slate-500 line-clamp-2">{p.description}</p>
              <p className="mt-2 text-lg font-extrabold text-emerald-600">{formatNaira(p.price)}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {p.specs.slice(0, 3).map((s, i) => (
                  <span key={i} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">{s}</span>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button onClick={() => openEdit(p)} className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                  <Edit3 className="h-3 w-3" /> Edit
                </button>
                <button onClick={() => toggleActive(p)} className={`rounded-lg px-2 py-1.5 text-xs font-semibold ${p.active ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                  <Power className="h-3 w-3" />
                </button>
                <button onClick={() => handleDelete(p.id)} className="rounded-lg bg-red-50 px-2 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Product form modal */}
      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-sm font-bold text-slate-900">{editing ? "Edit Product" : "Add New Product"}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="max-h-[60vh] space-y-3 overflow-y-auto p-6">
              <FormField label="Product Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Price (₦)" type="number" value={String(form.price)} onChange={(v) => setForm({ ...form, price: parseInt(v) || 0 })} />
                <FormField label="Stock" type="number" value={String(form.stock)} onChange={(v) => setForm({ ...form, stock: parseInt(v) || 0 })} />
              </div>
              <FormField label="Category" value={form.category} onChange={(v) => setForm({ ...form, category: v })} />
              {/* Image upload */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Product Image</label>
                {form.image ? (
                  <div className="relative mb-2">
                    <img src={form.image} alt="Preview" className="h-32 w-full rounded-xl object-cover" />
                    <button
                      onClick={() => setForm({ ...form, image: "" })}
                      className="absolute right-2 top-2 rounded-lg bg-white/90 p-1.5 text-red-500 shadow-sm hover:bg-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-6 transition-all hover:border-emerald-400 hover:bg-emerald-50/50 ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                    {uploading ? (
                      <>
                        <Loader2 className="mb-2 h-6 w-6 animate-spin text-emerald-500" />
                        <span className="text-xs font-medium text-slate-500">Uploading...</span>
                      </>
                    ) : (
                      <>
                        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
                          <Upload className="h-5 w-5 text-emerald-600" />
                        </div>
                        <span className="text-xs font-semibold text-slate-600">Click to upload image</span>
                        <span className="mt-0.5 text-[10px] text-slate-400">PNG, JPG up to 5MB</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await uploadImage(file);
                        if (url) {
                          setForm({ ...form, image: url });
                        } else {
                          alert("Could not upload image. Please try again.");
                        }
                      }}
                    />
                  </label>
                )}
              </div>
              <FormField label="Description" value={form.description} onChange={(v) => setForm({ ...form, description: v })} multiline />
              <FormField label="Specs (comma-separated)" value={form.specs} onChange={(v) => setForm({ ...form, specs: v })} />
            </div>
            <div className="flex gap-3 border-t border-slate-100 px-6 py-4">
              <button onClick={() => setShowForm(false)} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button onClick={handleSave} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-white hover:bg-emerald-600">
                <Save className="h-4 w-4" /> {editing ? "Update" : "Add Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Payment Settings Tab ----

function PaymentSettingsTab({ renterId }: { renterId: string }) {
  const [settings, setSettings] = useState<RenterPaymentSettingsRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({ payment_method: "paystack", payment_email: "", bank_name: "", account_number: "", account_name: "" });

  useEffect(() => {
    supabase.from("renter_payment_settings").select("*").eq("renter_id", renterId).maybeSingle().then(({ data }) => {
      if (data) {
        setSettings(data);
        setForm({ payment_method: data.payment_method, payment_email: data.payment_email ?? "", bank_name: data.bank_name ?? "", account_number: data.account_number ?? "", account_name: data.account_name ?? "" });
      }
      setLoading(false);
    });
  }, [renterId]);

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      renter_id: renterId,
      payment_method: form.payment_method,
      payment_email: form.payment_email || null,
      bank_name: form.bank_name || null,
      account_number: form.account_number || null,
      account_name: form.account_name || null,
      is_configured: form.payment_method === "bank_transfer"
        ? !!(form.bank_name.trim() && form.account_number.trim() && form.account_name.trim())
        : !!(form.payment_email.trim()),
      updated_at: new Date().toISOString(),
    };
    if (settings) {
      await supabase.from("renter_payment_settings").update(payload).eq("id", settings.id);
    } else {
      await supabase.from("renter_payment_settings").insert(payload);
    }
    setSaved(true);
    setSaving(false);
    setTimeout(() => setSaved(false), 3000);
  };

  if (loading) return <div className="p-8 text-center text-sm text-slate-400">Loading...</div>;

  const bankConfigured = form.payment_method === "bank_transfer"
    ? !!(form.bank_name.trim() && form.account_number.trim() && form.account_name.trim())
    : !!(form.payment_email.trim());

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h2 className="text-base font-bold text-slate-900">Payment Gateway Setup</h2>
        <p className="text-xs text-slate-400">Configure how your customers pay you directly.</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-4">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">Payment Method</label>
          <div className="grid grid-cols-3 gap-2">
            {(["paystack", "flutterwave", "bank_transfer"] as const).map((method) => (
              <button
                key={method}
                onClick={() => setForm({ ...form, payment_method: method })}
                className={`rounded-lg border-2 py-2 text-xs font-semibold capitalize transition-all ${
                  form.payment_method === method ? "border-emerald-400 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500 hover:border-slate-300"
                }`}
              >
                {method.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {(form.payment_method === "paystack" || form.payment_method === "flutterwave") && (
          <div className="mb-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Payment Email / Account ID</label>
            <input
              type="text"
              value={form.payment_email}
              onChange={(e) => setForm({ ...form, payment_email: e.target.value })}
              placeholder="your@email.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
            <p className="mt-1 text-[10px] text-slate-400">Customers will be redirected to this payment gateway to pay you directly.</p>
          </div>
        )}

        {form.payment_method === "bank_transfer" && (
          <>
            <div className="mb-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Bank Name</label>
              <input
                type="text"
                value={form.bank_name}
                onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                placeholder="e.g. GTBank"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <div className="mb-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Account Name</label>
              <input
                type="text"
                value={form.account_name}
                onChange={(e) => setForm({ ...form, account_name: e.target.value })}
                placeholder="e.g. John Doe"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <div className="mb-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Account Number</label>
              <input
                type="text"
                value={form.account_number}
                onChange={(e) => setForm({ ...form, account_number: e.target.value })}
                placeholder="0123456789"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
              <p className="mt-1 text-[10px] text-slate-400">Your account details are stored securely and not shown on the storefront.</p>
            </div>
          </>
        )}

        <div className={`rounded-lg p-3 text-xs ${bankConfigured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
          {bankConfigured ? "✓ Payment gateway is configured and active." : "⚠ Payment gateway is not yet configured."}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50">
          <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Settings"}
        </button>
        {saved && <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600"><Check className="h-4 w-4" /> Saved!</p>}
      </div>
    </div>
  );
}

// ---- Social Links Tab ----

const socialPlatforms = [
  { id: "facebook", label: "Facebook", icon: Facebook, color: "text-blue-600" },
  { id: "instagram", label: "Instagram", icon: Instagram, color: "text-pink-600" },
  { id: "twitter", label: "Twitter / X", icon: Twitter, color: "text-slate-700" },
  { id: "youtube", label: "YouTube", icon: Youtube, color: "text-red-600" },
  { id: "whatsapp", label: "WhatsApp", icon: MessageSquare, color: "text-green-600" },
  { id: "website", label: "Website", icon: LinkIcon, color: "text-slate-600" },
];

function SocialLinksTab({ renterId }: { renterId: string }) {
  const [links, setLinks] = useState<RenterSocialLinkRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [urls, setUrls] = useState<Record<string, string>>({});

  const fetchLinks = useCallback(async () => {
    const { data } = await supabase.from("renter_social_links").select("*").eq("renter_id", renterId);
    setLinks(data ?? []);
    const map: Record<string, string> = {};
    (data ?? []).forEach((l) => { map[l.platform] = l.url; });
    setUrls(map);
    setLoading(false);
  }, [renterId]);

  useEffect(() => { fetchLinks(); }, [fetchLinks]);

  const handleSave = async (platform: string) => {
    const url = urls[platform]?.trim();
    if (!url) return;
    const existing = links.find((l) => l.platform === platform);
    if (existing) {
      await supabase.from("renter_social_links").update({ url }).eq("id", existing.id);
    } else {
      await supabase.from("renter_social_links").insert({ renter_id: renterId, platform, url });
    }
    fetchLinks();
  };

  if (loading) return <div className="p-8 text-center text-sm text-slate-400">Loading...</div>;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h2 className="text-base font-bold text-slate-900">Social Media Links</h2>
        <p className="text-xs text-slate-400">Connect your social accounts to launch ad campaigns and reach more customers.</p>
      </div>

      <div className="space-y-3">
        {socialPlatforms.map((platform) => {
          const Icon = platform.icon;
          const hasLink = links.some((l) => l.platform === platform.id);
          return (
            <div key={platform.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100">
                <Icon className={`h-5 w-5 ${platform.color}`} />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-slate-700">{platform.label}</p>
                <input
                  type="url"
                  value={urls[platform.id] ?? ""}
                  onChange={(e) => setUrls({ ...urls, [platform.id]: e.target.value })}
                  placeholder={`https://${platform.id}.com/your-store`}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-emerald-400 focus:bg-white"
                />
              </div>
              <button
                onClick={() => handleSave(platform.id)}
                className="flex-shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {hasLink ? "Update" : "Save"}
              </button>
              {hasLink && (
                <a href={urls[platform.id]} target="_blank" rel="noopener noreferrer" className="flex-shrink-0 text-emerald-500">
                  <LinkIcon className="h-4 w-4" />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---- Renter Chat Logs (same as before, shared) ----

function RenterChatLogsTab() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg shadow-slate-200/50">
      <MessageSquare className="mx-auto mb-3 h-10 w-10 text-slate-300" />
      <p className="text-sm font-medium text-slate-500">Chat logs are available in the main admin panel.</p>
      <p className="mt-1 text-xs text-slate-400">Customer conversations with your AI agent are tracked there.</p>
    </div>
  );
}

// ---- Renter Analytics ----

function RenterAnalyticsTab() {
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("sales").select("*").order("created_at", { ascending: false }).then(({ data }) => {
      setSales(data ?? []);
      setLoading(false);
    });
  }, []);

  const revenue = sales.reduce((sum, s) => sum + s.final_price, 0);
  const saved = sales.reduce((sum, s) => sum + (s.original_price - s.final_price), 0);

  if (loading) return <div className="p-8 text-center text-sm text-slate-400">Loading...</div>;

  const cards = [
    { icon: DollarSign, label: "Revenue", value: formatNaira(revenue), color: "emerald" },
    { icon: ShoppingBag, label: "Sales", value: String(sales.length), color: "blue" },
    { icon: TrendingUp, label: "Discounts Given", value: formatNaira(saved), color: "amber" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          const cm: Record<string, string> = { emerald: "bg-emerald-50 text-emerald-700 border-emerald-100", blue: "bg-blue-50 text-blue-700 border-blue-100", amber: "bg-amber-50 text-amber-700 border-amber-100" };
          return (
            <div key={c.label} className={`rounded-2xl border p-5 ${cm[c.color]}`}>
              <Icon className="mb-2 h-6 w-6" />
              <p className="text-xs uppercase tracking-wide opacity-60">{c.label}</p>
              <p className="text-2xl font-extrabold">{c.value}</p>
            </div>
          );
        })}
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
        <div className="border-b border-slate-100 p-4"><h2 className="text-base font-bold text-slate-900">Recent Sales</h2></div>
        <div className="max-h-[400px] overflow-y-auto">
          {sales.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">No sales yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase text-slate-400"><tr>
                <th className="px-4 py-3 text-left font-semibold">Product</th>
                <th className="px-4 py-3 text-right font-semibold">Price</th>
                <th className="px-4 py-3 text-right font-semibold">Discount</th>
                <th className="px-4 py-3 text-left font-semibold">Delivery Address</th>
                <th className="px-4 py-3 text-left font-semibold">Date</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {sales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">{s.product_name}</td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-emerald-600">{formatNaira(s.final_price)}</td>
                    <td className="px-4 py-3 text-right text-xs"><span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{s.discount_percent}%</span></td>
                    <td className="max-w-[200px] px-4 py-3 text-xs text-slate-500">
                      {s.delivery_address ? (
                        <span className="flex items-start gap-1"><MapPin className="mt-0.5 h-3 w-3 flex-shrink-0 text-emerald-500" />{s.delivery_address}</span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">{new Date(s.created_at).toLocaleDateString("en-NG", { month: "short", day: "numeric" })}</td>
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

// ---- Discount Rules Tab ----

function DiscountRulesTab({ renter, renterId, onRenterUpdate }: { renter: RenterRow; renterId: string; onRenterUpdate: (r: RenterRow | null) => void }) {
  const [form, setForm] = useState({
    max_discount_percent: renter.max_discount_percent ?? 10,
    promo_code: renter.promo_code ?? "",
    promo_discount_percent: renter.promo_discount_percent ?? 0,
    min_order_value: renter.min_order_value ?? 0,
    bulk_discount_threshold: renter.bulk_discount_threshold ?? 0,
    bulk_discount_percent: renter.bulk_discount_percent ?? 0,
    student_discount_percent: renter.student_discount_percent ?? 0,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    setError("");
    if (form.max_discount_percent < 0 || form.max_discount_percent > 90) {
      setError("Max discount must be between 0% and 90%.");
      return;
    }
    if (form.promo_discount_percent > form.max_discount_percent) {
      setError("Promo discount cannot exceed the max allowed discount.");
      return;
    }
    if (form.bulk_discount_percent > form.max_discount_percent) {
      setError("Bulk discount cannot exceed the max allowed discount.");
      return;
    }
    if (form.student_discount_percent > form.max_discount_percent) {
      setError("Student discount cannot exceed the max allowed discount.");
      return;
    }
    setSaving(true);
    const { error: updateError } = await supabase
      .from("renters")
      .update({
        max_discount_percent: form.max_discount_percent,
        promo_code: form.promo_code.trim() || null,
        promo_discount_percent: form.promo_discount_percent,
        min_order_value: form.min_order_value,
        bulk_discount_threshold: form.bulk_discount_threshold,
        bulk_discount_percent: form.bulk_discount_percent,
        student_discount_percent: form.student_discount_percent,
        updated_at: new Date().toISOString(),
      })
      .eq("id", renterId);
    setSaving(false);
    if (updateError) {
      setError("Could not save discount rules. Please try again.");
      return;
    }
    onRenterUpdate({ ...renter, ...form, promo_code: form.promo_code.trim() || null });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-5 flex items-center gap-2">
          <Percent className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">Discount & Promotion Rules</h2>
        </div>
        <p className="mb-5 text-xs text-slate-400">
          These rules control how much flexibility your AI sales agent has when negotiating prices with customers. The agent will never offer a discount above your max limit.
        </p>

        <div className="space-y-5">
          {/* Max Discount */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <Percent className="h-3 w-3" /> Maximum Allowed Discount (%)
            </label>
            <input
              type="number"
              min={0}
              max={90}
              value={form.max_discount_percent}
              onChange={(e) => setForm({ ...form, max_discount_percent: parseInt(e.target.value) || 0 })}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
            <p className="mt-1 text-[10px] text-slate-400">The highest discount your AI agent can offer during negotiation. Set to 0 to disable all discounts.</p>
          </div>

          {/* Promo Code */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <Tag className="h-3 w-3" /> Promo Code (optional)
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={form.promo_code}
                onChange={(e) => setForm({ ...form, promo_code: e.target.value.toUpperCase() })}
                placeholder="e.g. SAVE10"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
              <div>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={form.promo_discount_percent}
                  onChange={(e) => setForm({ ...form, promo_discount_percent: parseInt(e.target.value) || 0 })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  placeholder="Discount %"
                />
                <p className="mt-1 text-[10px] text-slate-400">Discount % applied when customer mentions this code.</p>
              </div>
            </div>
          </div>

          {/* Min Order Value */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <DollarSign className="h-3 w-3" /> Minimum Order Value for Discount (₦)
            </label>
            <input
              type="number"
              min={0}
              value={form.min_order_value}
              onChange={(e) => setForm({ ...form, min_order_value: parseInt(e.target.value) || 0 })}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
            <p className="mt-1 text-[10px] text-slate-400">Customers must buy at least this amount before any discount kicks in. Set to 0 for no minimum.</p>
          </div>

          {/* Bulk Discount */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <ShoppingBag className="h-3 w-3" /> Bulk Buy Discount
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <input
                  type="number"
                  min={0}
                  value={form.bulk_discount_threshold}
                  onChange={(e) => setForm({ ...form, bulk_discount_threshold: parseInt(e.target.value) || 0 })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  placeholder="Quantity threshold"
                />
                <p className="mt-1 text-[10px] text-slate-400">Min quantity to trigger bulk discount.</p>
              </div>
              <div>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={form.bulk_discount_percent}
                  onChange={(e) => setForm({ ...form, bulk_discount_percent: parseInt(e.target.value) || 0 })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  placeholder="Discount %"
                />
                <p className="mt-1 text-[10px] text-slate-400">Discount % for bulk purchases.</p>
              </div>
            </div>
          </div>

          {/* Student Discount */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <UserIcon className="h-3 w-3" /> Student Discount (%)
            </label>
            <input
              type="number"
              min={0}
              max={90}
              value={form.student_discount_percent}
              onChange={(e) => setForm({ ...form, student_discount_percent: parseInt(e.target.value) || 0 })}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
            <p className="mt-1 text-[10px] text-slate-400">Applied automatically when a customer mentions they're a student.</p>
          </div>

          {error && <p className="flex items-center gap-1.5 text-xs text-red-500"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}

          <div className="flex items-center gap-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Discount Rules"}
            </button>
            {saved && <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600"><Check className="h-4 w-4" /> Rules saved! Your AI agent is now using these limits.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---- Profile Settings Tab ----

function ProfileSettingsTab({ renter, renterId, onRenterUpdate }: { renter: RenterRow; renterId: string; onRenterUpdate: (r: RenterRow | null) => void }) {
  const [form, setForm] = useState({
    store_name: renter.store_name,
    email: renter.email ?? "",
    phone: renter.phone ?? "",
    whatsapp_number: renter.whatsapp_number ?? "",
    store_address: renter.store_address ?? "",
    business_category: renter.business_category,
    delivery_policy: renter.delivery_policy ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [nameError, setNameError] = useState("");

  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [pwSaved, setPwSaved] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  const handleSaveProfile = async () => {
    setNameError("");
    if (!form.store_name.trim()) {
      setNameError("Store name cannot be empty.");
      return;
    }
    if (form.store_name.trim().toLowerCase() !== renter.store_name.toLowerCase()) {
      const { data: existing } = await supabase
        .from("renters")
        .select("id")
        .ilike("store_name", form.store_name.trim())
        .neq("id", renterId)
        .maybeSingle();
      if (existing) {
        setNameError("This shop name is already taken. Please choose a unique name.");
        return;
      }
    }
    setSaving(true);
    const { error } = await supabase
      .from("renters")
      .update({
        store_name: form.store_name,
        email: form.email || null,
        phone: form.phone || null,
        whatsapp_number: form.whatsapp_number || null,
        store_address: form.store_address || null,
        business_category: form.business_category,
        delivery_policy: form.delivery_policy || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", renterId);
    setSaving(false);
    if (error) {
      if (error.code === "23505") {
        setNameError("This shop name is already taken. Please choose a unique name.");
      }
    } else {
      onRenterUpdate({ ...renter, store_name: form.store_name, email: form.email || null, phone: form.phone || null, whatsapp_number: form.whatsapp_number || null, store_address: form.store_address || null, business_category: form.business_category, delivery_policy: form.delivery_policy || null });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const handleChangePassword = async () => {
    setPwError("");
    if (pwForm.current !== (renter.password ?? "")) {
      setPwError("Current password is incorrect.");
      return;
    }
    if (pwForm.next.length < 6) {
      setPwError("New password must be at least 6 characters.");
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError("New passwords do not match.");
      return;
    }
    setPwSaving(true);
    const { data: existing } = await supabase
      .from("renters")
      .select("id")
      .eq("password", pwForm.next)
      .neq("id", renterId)
      .maybeSingle();
    if (existing) {
      setPwError("This password is already in use by another store.");
      setPwSaving(false);
      return;
    }
    const { error } = await supabase
      .from("renters")
      .update({ password: pwForm.next, updated_at: new Date().toISOString() })
      .eq("id", renterId);
    setPwSaving(false);
    if (error) {
      setPwError("Could not save password. Please try again.");
    } else {
      onRenterUpdate({ ...renter, password: pwForm.next });
      setPwForm({ current: "", next: "", confirm: "" });
      setPwSaved(true);
      setTimeout(() => setPwSaved(false), 3000);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Store Information */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-5 flex items-center gap-2">
          <Store className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">Store Information</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Store / Business Name</label>
            <input
              type="text"
              value={form.store_name}
              onChange={(e) => setForm({ ...form, store_name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400"><Mail className="h-3 w-3" /> Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="store@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400"><Phone className="h-3 w-3" /> Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="08012345678"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400"><MessageSquare className="h-3 w-3" /> WhatsApp Number</label>
            <input
              type="tel"
              value={form.whatsapp_number}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              placeholder="2348012345678"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
            <p className="mt-1 text-[10px] text-slate-400">Link your WhatsApp to get instant order alerts. Use international format without + (e.g. 2348012345678).</p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Business Category</label>
            <select
              value={form.business_category}
              onChange={(e) => setForm({ ...form, business_category: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            >
              {BUSINESS_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <p className="mt-1 text-[10px] text-slate-400">Shown on your storefront so customers know what you offer.</p>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400"><MapPin className="h-3 w-3" /> Physical Store Address</label>
            <textarea
              value={form.store_address}
              onChange={(e) => setForm({ ...form, store_address: e.target.value })}
              placeholder="Enter your physical store/shop address. Customers will see this when they ask the AI agent for your location."
              rows={2}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
            <p className="mt-1 text-[10px] text-slate-400">This address is shared by the AI agent when customers ask for your store location or pickup point.</p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Delivery Policy</label>
            <textarea
              value={form.delivery_policy}
              onChange={(e) => setForm({ ...form, delivery_policy: e.target.value })}
              placeholder="e.g. We deliver within Lagos in 1-2 days. Nationwide delivery takes 3-5 days. Returns accepted within 7 days."
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
            <p className="mt-1 text-[10px] text-slate-400">Shared with customers when they ask about delivery, shipping, or returns.</p>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleSaveProfile}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
            </button>
            {saved && <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600"><Check className="h-4 w-4" /> Saved!</p>}
          </div>
        </div>
      </div>

      {/* Profile Credentials */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-5 flex items-center gap-2">
          <UserIcon className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">Profile Credentials</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Current Password</label>
            <input
              type="password"
              value={pwForm.current}
              onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
              placeholder="Enter your current password"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">New Password</label>
              <input
                type="password"
                value={pwForm.next}
                onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Confirm New Password</label>
              <input
                type="password"
                value={pwForm.confirm}
                onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {pwError && <p className="flex items-center gap-1.5 text-xs text-red-500"><AlertCircle className="h-3.5 w-3.5" />{pwError}</p>}

          <div className="flex items-center gap-4">
            <button
              onClick={handleChangePassword}
              disabled={pwSaving}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Lock className="h-4 w-4" /> {pwSaving ? "Saving..." : "Update Password"}
            </button>
            {pwSaved && <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600"><Check className="h-4 w-4" /> Password updated!</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---- Form Field Helper ----

function FormField({ label, value, onChange, type = "text", multiline = false }: { label: string; value: string; onChange: (v: string) => void; type?: string; multiline?: boolean }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</label>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
        />
      )}
    </div>
  );
}
