import { useState, useEffect } from "react";
import {
  Brain,
  Zap,
  Shield,
  Lock,
  KeyRound,
  Store,
  MapPin,
  MessageCircle,
  ShoppingBag,
  ShieldCheck,
  Mail,
} from "lucide-react";
import { ChatPanel } from "@/components/ChatPanel";
import { ProductCatalog } from "@/components/ProductCatalog";
import { StatsBar } from "@/components/StatsBar";
import { RenterAdmin } from "@/components/RenterAdmin";
import { DeveloperDashboard } from "@/components/DeveloperDashboard";
import { PaywallModal } from "@/components/PaywallModal";
import { Product } from "@/data/products";
import { supabase } from "@/lib/supabase";
import { SystemSettingsRow } from "@/lib/types";
import { useRenterProducts } from "@/lib/useRenterProducts";
import { MarketplaceFeed } from "@/components/MarketplaceFeed";
import { SupportModal } from "@/components/SupportModal";
import { StorefrontPortfolio } from "@/components/StorefrontPortfolio";
import { CustomerSignInGate } from "@/components/CustomerSignInGate";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ShowMeAround, TourStep, hasSeenTour, tourStorageKey } from "@/components/ShowMeAround";
import { useCustomerSession } from "@/lib/useCustomerSession";
import { usePresence } from "@/lib/usePresence";
import { LifeBuoy } from "lucide-react";

function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const handler = () => setHash(window.location.hash);
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);
  return hash;
}

function parseStoreSlug(hash: string): string | null {
  const match = hash.match(/^#\/store\/(.+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}



const STOREFRONT_TOUR: TourStep[] = [
  { icon: ShoppingBag, title: "Browse the catalog", body: "Every product this store sells is listed here. Tap any item to see its details and price." },
  { icon: MessageCircle, title: "Chat with the AI sales agent", body: "Ask about products, get recommendations, and negotiate a fair price in real time." },
  { icon: MapPin, title: "Find the store", body: "The shop's physical address appears under the store name. Ask the agent for pickup details at any time." },
  { icon: ShieldCheck, title: "Buy with confidence", body: "Your account keeps your conversations and orders linked to you. Payments are secured by Paystack." },
];

// ---- Storefront for a specific renter ----

function StoreFront({ storeSlug, userId, onlineCount }: { storeSlug?: string; userId: string; onlineCount: number }) {
  const [settings, setSettings] = useState<SystemSettingsRow | null>(null);
  const { products, storeName, storeInfo, businessCategory, whatsappNumber, renterEmail, discountRules, renterId, loading, notFound } = useRenterProducts(storeSlug);
  const [showSupport, setShowSupport] = useState(false);
  const [showTour, setShowTour] = useState(() => !hasSeenTour(tourStorageKey("customer", userId)));

  useEffect(() => {
    supabase
      .from("system_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => setSettings(data));
  }, []);

  const handleBuyClick = (product: Product) => {
    window.dispatchEvent(
      new CustomEvent("vendorbot:buy", { detail: `I want to buy the ${product.name}` })
    );
  };

  const maxDiscount = settings?.max_discount_percent ?? 10;
  const agentActive = settings?.agent_active ?? true;

  if (notFound) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-emerald-50/30 px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-200">
            <Store className="h-8 w-8 text-slate-400" />
          </div>
          <h1 className="text-xl font-bold text-slate-800">Store Not Found</h1>
          <p className="mt-2 text-sm text-slate-500">
            This store doesn't exist or hasn't been approved yet.
          </p>
          <button
            onClick={() => { window.location.hash = ""; }}
            className="mt-6 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Browse All Stores
          </button>
        </div>
      </div>
    );
  }

  const heroTagline = loading
    ? "Loading your store..."
    : products.length > 0
      ? `Browse premium products from ${storeName}, chat with our AI agent, and negotiate the best prices — anytime, day or night.`
      : `${storeName} is setting up their product catalog. Check back soon!`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-emerald-50/30">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <button
              onClick={() => { window.location.hash = ""; }}
              className="flex items-center gap-3"
            >
              <div className="relative">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-500/30">
                  <Brain className="h-5 w-5 text-white" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                </span>
              </div>
              <div className="text-left">
                <h1 className="text-base font-extrabold leading-tight text-slate-900 sm:text-lg">
                  {loading ? "VendorMind" : storeName}
                </h1>
                <p className="text-[11px] font-medium text-emerald-600">24/7 VendorMind Automated Sales Agent</p>
              </div>
            </button>

            <div className="flex items-center gap-3 md:gap-5">
              <button
                onClick={() => { window.location.hash = ""; }}
                className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50"
              >
                <Store className="h-3 w-3" />
                <span className="hidden sm:inline">All Stores</span>
              </button>

              <div className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 md:flex">
                <Zap className="h-4 w-4 text-amber-500" />
                Instant Responses
              </div>
              <div className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 md:flex">
                <Shield className="h-4 w-4 text-blue-500" />
                Secure Payments
              </div>

              <button
                onClick={() => setShowSupport(true)}
                className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50"
                title="Report an Issue / Contact Support"
              >
                <LifeBuoy className="h-3 w-3" />
                <span className="hidden sm:inline">Support</span>
              </button>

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
                <span className="text-xs font-semibold text-emerald-700">Live Now</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Hero tagline */}
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {loading ? "Welcome" : storeName}
          </h2>
          {businessCategory && (
            <span className="mt-2 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">{businessCategory}</span>
          )}
          <p className="mt-1 text-sm text-slate-500">{heroTagline}</p>
          {storeInfo.storeAddress && (
            <p className="mt-3 inline-flex items-start gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm">
              <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
              <span>{storeInfo.storeAddress}</span>
            </p>
          )}
          {onlineCount > 0 && (
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              {onlineCount} {onlineCount === 1 ? "person" : "people"} online now
            </p>
          )}
        </div>

        {/* Chat + Catalog grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="h-[600px] lg:col-span-2 lg:h-[700px]">
            <ChatPanel products={products} storeName={storeName} maxDiscount={maxDiscount} agentActive={agentActive} storeInfo={storeInfo} discountRules={discountRules} renterId={renterId} renterEmail={renterEmail} whatsappNumber={whatsappNumber} />
          </div>
          <div className="h-[600px] lg:col-span-3 lg:h-[700px]">
            <ProductCatalog products={products} storeName={storeName} onBuyClick={handleBuyClick} />
          </div>
        </div>

        {renterId && <StorefrontPortfolio renterId={renterId} />}

        <div className="mt-6">
          <StatsBar />
        </div>

        <footer className="mt-8 border-t border-slate-200 pt-6 pb-4 text-center">
          <div className="mb-3 flex items-center justify-center gap-3">
            <button
              onClick={() => setShowSupport(true)}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-all hover:border-emerald-300 hover:text-emerald-600"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              Report an Issue / Contact Support
            </button>
          </div>
          <p className="text-xs text-slate-400">
            VendorMind · Powered by intelligent automation · Payments secured by Paystack
          </p>
        </footer>
      </main>

      {showTour && (
        <ShowMeAround
          steps={STOREFRONT_TOUR}
          storageKey={tourStorageKey("customer", userId)}
          onClose={() => setShowTour(false)}
        />
      )}

      {showSupport && renterId && (
        <SupportModal
          renterId={renterId}
          storeName={storeName}
          onClose={() => setShowSupport(false)}
        />
      )}
    </div>
  );
}

// ---- Renter Admin Gateway (login + paywall) ----

function RenterAdminGateway({ onExit }: { onExit: () => void }) {
  const [showPaywall, setShowPaywall] = useState(true);
  const [renterId, setRenterId] = useState<string | null>(null);
  const [loginMode, setLoginMode] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginStoreName, setLoginStoreName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [legacyMode, setLegacyMode] = useState(false);
  const [loggedInRenterId, setLoggedInRenterId] = useState<string | null>(null);

  const isAccessActive = (row: {
    access_granted: boolean | null;
    access_fee_paid: boolean | null;
    trial_ends_at: string | null;
    subscription_end: string | null;
  }): boolean => {
    if (!row.access_granted) return false;
    const now = Date.now();
    const trialActive = !row.access_fee_paid && row.trial_ends_at != null
      && new Date(row.trial_ends_at).getTime() >= now;
    const planActive = !!row.access_fee_paid && row.subscription_end != null
      && new Date(row.subscription_end).getTime() >= now;
    return trialActive || planActive;
  };

  useEffect(() => {
    let active = true;

    // 1. A Supabase Auth session (email verified at signup) grants instant
    //    access on refresh — look up the store linked to the signed-in user.
    supabase.auth.getSession().then(async ({ data: { session: authSession } }) => {
      if (!active) return;
      if (authSession?.user) {
        const { data: row } = await supabase
          .from("renters")
          .select("id, access_granted, access_fee_paid, trial_ends_at, subscription_end")
          .eq("auth_user_id", authSession.user.id)
          .maybeSingle();
        if (!active) return;
        if (row && isAccessActive(row as never)) {
          sessionStorage.setItem("vendormind_renter_id", (row as { id: string }).id);
          sessionStorage.setItem("vendormind_renter_name", (row as { store_name?: string }).store_name ?? "");
          setLoggedInRenterId((row as { id: string }).id);
          setShowPaywall(false);
          return;
        }
      }

      // 2. Fall back to a stored renter id (legacy store-name sessions).
      const existing = sessionStorage.getItem("vendormind_renter_id");
      if (!existing) return;
      const { data: row } = await supabase
        .from("renters")
        .select("id, access_granted, access_fee_paid, trial_ends_at, subscription_end")
        .eq("id", existing)
        .maybeSingle();
      if (!active) return;
      if (row && isAccessActive(row as never)) {
        setLoggedInRenterId(existing);
        setShowPaywall(false);
      } else {
        sessionStorage.removeItem("vendormind_renter_id");
        sessionStorage.removeItem("vendormind_renter_name");
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const handlePaid = (id: string) => {
    sessionStorage.setItem("vendormind_renter_id", id);
    setRenterId(id);
    setShowPaywall(false);
    setLoginMode(false);
  };

  // Primary login: email + password through Supabase Auth, then instant entry.
  const handleAuthLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!loginEmail.trim()) {
      setLoginError("Please enter your email address.");
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError("Please enter your password.");
      return;
    }

    setLoggingIn(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error || !data.user) {
        setLoginError(error?.message.includes("Invalid login")
          ? "Incorrect email or password. Please try again."
          : error?.message.includes("not confirmed")
            ? "Please verify your email first, then sign in."
            : "Could not sign you in. Please check your details and try again.");
        return;
      }

      const { data: row } = await supabase
        .from("renters")
        .select("id, store_name, access_granted, access_fee_paid, trial_ends_at, subscription_end")
        .eq("auth_user_id", data.user.id)
        .maybeSingle();

      const store = row as { id: string; store_name: string; access_granted: boolean | null; access_fee_paid: boolean | null; trial_ends_at: string | null; subscription_end: string | null } | null;
      if (!store) {
        setLoginError("No store is linked to this account yet. Complete registration first.");
        return;
      }
      if (!isAccessActive(store)) {
        setLoginError("Your access is pending developer approval or has expired. Please check back or renew.");
        return;
      }

      sessionStorage.setItem("vendormind_renter_id", store.id);
      sessionStorage.setItem("vendormind_renter_name", store.store_name);
      setLoggedInRenterId(store.id);
      setShowPaywall(false);
      setLoginMode(false);
    } catch {
      setLoginError("Something went wrong. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  };

  // Legacy fallback for pre-auth stores created with a store name + password.
  const handleLegacyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!loginStoreName.trim()) {
      setLoginError("Please enter your store name.");
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError("Please enter your password.");
      return;
    }

    setLoggingIn(true);
    try {
      const { data, error } = await supabase
        .from("renters")
        .select("id, store_name, password, access_granted")
        .ilike("store_name", loginStoreName.trim())
        .maybeSingle();

      if (error || !data) {
        setLoginError("No store found with that name. Check your spelling or create a new account.");
        return;
      }

      const match = data as { id: string; store_name: string; password: string | null; access_granted: boolean };

      if (match.password !== loginPassword) {
        setLoginError("Incorrect password. Please try again.");
        return;
      }

      if (!match.access_granted) {
        setLoginError("Your access is pending developer approval. Please check back shortly.");
        return;
      }

      sessionStorage.setItem("vendormind_renter_id", match.id);
      sessionStorage.setItem("vendormind_renter_name", match.store_name);
      setLoggedInRenterId(match.id);
      setLoginMode(false);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!loginStoreName.trim()) {
      setLoginError("Please enter your store name.");
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError("Please enter your password.");
      return;
    }

    const { data, error } = await supabase
      .from("renters")
      .select("id, store_name, password, access_granted")
      .ilike("store_name", loginStoreName.trim())
      .maybeSingle();

    if (error || !data) {
      setLoginError("No store found with that name. Check your spelling or create a new account.");
      return;
    }

    const match = data as { id: string; store_name: string; password: string | null; access_granted: boolean };

    if (match.password !== loginPassword) {
      setLoginError("Incorrect password. Please try again.");
      return;
    }

    if (!match.access_granted) {
      setLoginError("Your access is pending developer approval. Please check back shortly.");
      return;
    }

    sessionStorage.setItem("vendormind_renter_id", match.id);
    sessionStorage.setItem("vendormind_renter_name", match.store_name);
    setLoggedInRenterId(match.id);
    setLoginMode(false);
  };

  // If logged in, show renter dashboard
  if (loggedInRenterId) {
    return <RenterAdmin renterId={loggedInRenterId} onExit={onExit} />;
  }

  // If just paid, show password setup (via RenterAdmin which handles it)
  if (renterId) {
    return <RenterAdmin renterId={renterId} onExit={onExit} />;
  }

  // Show login or paywall
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-500/30">
            <Brain className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">Store Admin Access</h1>
          <p className="mt-1 text-sm text-slate-400">
            {loginMode ? (legacyMode ? "Sign in with your store name and password" : "Sign in with your email and password") : "Get your own AI-powered store"}
          </p>
        </div>

        {loginMode ? (
          legacyMode ? (
            <form onSubmit={handleLegacyLogin} className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
              <div className="mb-4">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">Store Name</label>
                <div className="relative">
                  <Store className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={loginStoreName}
                    onChange={(e) => { setLoginStoreName(e.target.value); setLoginError(""); }}
                    placeholder="e.g. TechHub Nigeria"
                    autoFocus
                    className="w-full rounded-xl border border-slate-600 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
              <div className="mb-4">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">Password</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => { setLoginPassword(e.target.value); setLoginError(""); }}
                    placeholder="Enter your unique password..."
                    className="w-full rounded-xl border border-slate-600 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
              {loginError && (
                <p className="mb-3 flex items-center gap-1.5 text-xs text-red-400">
                  <span className="text-red-400">!</span>{loginError}
                </p>
              )}
              <button type="submit" disabled={loggingIn} className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-50">
                {loggingIn ? "Signing in..." : "Login to My Dashboard"}
              </button>
              <button type="button" onClick={() => { setLegacyMode(false); setLoginError(""); }} className="mt-3 w-full text-center text-xs text-slate-400 hover:text-slate-200">
                Sign in with email instead →
              </button>
              <button type="button" onClick={onExit} className="mt-2 w-full text-center text-xs text-slate-500 hover:text-slate-300">← Back to stores</button>
            </form>
          ) : (
          <form onSubmit={handleAuthLogin} className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
            <div className="mb-4">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => { setLoginEmail(e.target.value); setLoginError(""); }}
                  placeholder="your@email.com"
                  autoFocus
                  className="w-full rounded-xl border border-slate-600 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
            <div className="mb-4">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">Password</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => { setLoginPassword(e.target.value); setLoginError(""); }}
                  placeholder="Your password"
                  className="w-full rounded-xl border border-slate-600 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
            {loginError && (
              <p className="mb-3 flex items-center gap-1.5 text-xs text-red-400">
                <span className="text-red-400">!</span>{loginError}
              </p>
            )}
            <button type="submit" disabled={loggingIn} className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-50">
              {loggingIn ? "Signing in..." : "Login to My Dashboard"}
            </button>
            <button type="button" onClick={() => { setLegacyMode(true); setLoginError(""); }} className="mt-3 w-full text-center text-xs text-slate-400 hover:text-slate-200">
              Created a store before email sign-in? Use store name →
            </button>
            <button type="button" onClick={onExit} className="mt-2 w-full text-center text-xs text-slate-500 hover:text-slate-300">← Back to stores</button>
          </form>
          )
        ) : (
          <div className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
            <div className="mb-4 space-y-3">
              <div className="flex items-start gap-3 rounded-xl bg-slate-900/50 p-3">
                <Lock className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold text-white">Your Own AI Store</p>
                  <p className="text-xs text-slate-400">Each store owner gets a unique storefront URL, AI sales agent, and admin dashboard.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-slate-900/50 p-3">
                <Shield className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-400" />
                <div>
                  <p className="text-sm font-semibold text-white">Developer Approved</p>
                  <p className="text-xs text-slate-400">Access is granted by Ikenna-Tech after payment verification.</p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowPaywall(true)}
              className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98]"
            >
              Get Admin Access — Subscribe Now
            </button>
            <button type="button" onClick={() => { setLoginMode(true); }} className="mt-3 w-full text-center text-xs text-slate-400 hover:text-slate-200">
              Already have a store? Login here →
            </button>
            <button type="button" onClick={onExit} className="mt-2 w-full text-center text-xs text-slate-500 hover:text-slate-300">← Back to stores</button>
          </div>
        )}
      </div>

      {showPaywall && (
        <PaywallModal
          onClose={() => setShowPaywall(false)}
          onPaid={handlePaid}
        />
      )}
    </div>
  );
}

function App() {
  const hash = useHashRoute();
  const { session, checking, email } = useCustomerSession();
  const onlineCount = usePresence(email, session ? "customer" : "visitor");

  // Route: #/store/:slug — renter-specific storefront
  const storeSlug = parseStoreSlug(hash);
  if (storeSlug) {
    if (checking) return <div className="min-h-screen bg-slate-100" />;
    if (!session) return <CustomerSignInGate storeName="this store" />;
    return <StoreFront storeSlug={storeSlug} userId={session.user.id} onlineCount={onlineCount} />;
  }

  if (hash === "#/admin") {
    return (
      <ErrorBoundary label="Admin Dashboard">
        <RenterAdminGateway onExit={() => { window.location.hash = ""; }} />
      </ErrorBoundary>
    );
  }

  if (hash === "#/developer") {
    return (
      <ErrorBoundary label="Developer Console">
        <DeveloperDashboard onExit={() => { window.location.hash = ""; }} />
      </ErrorBoundary>
    );
  }

  // Default: global marketplace feed
  return <MarketplaceFeed />;
}

export default App;
