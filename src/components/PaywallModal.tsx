import { useState, useEffect } from "react";
import { X, Building2, Lock, Check, AlertCircle, Loader2, Calendar, Copy, Upload, Gift, Eye, EyeOff, MailCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { BUSINESS_CATEGORIES, SUBSCRIPTION_PLANS, TRIAL_DAYS } from "@/lib/types";
import { formatNaira } from "@/data/products";
import { getDeviceId, withTimeout } from "@/lib/requestUtils";

interface PaywallModalProps {
  onClose: () => void;
  onPaid: (renterId: string) => void;
}

type PaywallStage = "plans" | "otp" | "payment" | "processing" | "success";

interface DeveloperPayout {
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
}

interface rentersRow {
  id: string;
}

const REQUEST_TIMEOUT_MS = 10000;
const UNLOCK_DELAY_MS = 1200;

function friendlyAuthError(message: string): string {
  if (message.includes("already registered")) return "Email already registered — please sign in instead.";
  if (message.includes("Password")) return message;
  if (message.includes("rate limit")) return "Too many attempts. Please wait a minute and try again.";
  if (message.includes("invalid")) return "That email address doesn't look valid. Please check it and try again.";
  return "Could not create your account. Please check your details and try again.";
}

export function PaywallModal({ onClose, onPaid }: PaywallModalProps) {
  const [stage, setStage] = useState<PaywallStage>("plans");
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [storeName, setStoreName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [category, setCategory] = useState<string>(BUSINESS_CATEGORIES[0]);
  const [transferRef, setTransferRef] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [renterId, setRenterId] = useState("");
  const [busy, setBusy] = useState(false);
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);
  const [payout, setPayout] = useState<DeveloperPayout | null>(null);
  const [copied, setCopied] = useState(false);
  // Set once signUp succeeds: the auth user exists but is not verified yet.
  const [pendingEmail, setPendingEmail] = useState("");

  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan);
  const deviceId = getDeviceId();
  const isTrial = !selectedPlan;

  useEffect(() => {
    supabase
      .from("developer_payout_settings")
      .select("bank_name, account_number, account_name")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setPayout(data);
      });
  }, []);

  const validateStoreName = async (name: string): Promise<boolean> => {
    const { data } = await supabase
      .from("renters")
      .select("id")
      .ilike("store_name", name.trim())
      .maybeSingle();
    return !data;
  };

  // Auth first: validate the form, create the auth account, then move to OTP.
  // No store record exists until the email code is verified.
  const handleSignUp = async () => {
    setError("");
    if (!storeName.trim()) {
      setError("Please enter your store name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    setProcessingLabel("Creating your account...");

    try {
      const isUnique = await withTimeout(validateStoreName(storeName), REQUEST_TIMEOUT_MS);
      if (!isUnique) {
        setError("Store name already taken — please choose a different business name.");
        return;
      }

      const { error: signUpError } = await withTimeout(
        supabase.auth.signUp({ email: email.trim(), password }),
        REQUEST_TIMEOUT_MS,
      );
      if (signUpError) {
        setError(friendlyAuthError(signUpError.message));
        return;
      }

      setPendingEmail(email.trim());
      setOtp("");
      setStage("otp");
    } catch (err) {
      setError(err instanceof Error && err.message === "REQUEST_TIMEOUT"
        ? "The request timed out. Check your connection and try again."
        : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
      setProcessingLabel(null);
    }
  };

  // Verify the 6-digit code, then create the store linked to auth.uid()
  // server-side. Trial stores go straight into the dashboard.
  const handleVerifyOtp = async () => {
    setError("");
    if (otp.trim().length < 6) {
      setError("Enter the 6-digit code we sent to your email.");
      return;
    }

    setBusy(true);
    setProcessingLabel("Verifying your code...");

    try {
      const { error: verifyError } = await withTimeout(
        supabase.auth.verifyOtp({
          email: pendingEmail,
          token: otp.trim(),
          type: "email",
        }),
        REQUEST_TIMEOUT_MS,
      );
      if (verifyError) {
        setError(verifyError.message.includes("expired")
          ? "That code has expired. Please request a new one."
          : verifyError.message.includes("Invalid") || verifyError.message.includes("invalid")
            ? "That code isn't correct. Please check your email and try again."
            : "Could not verify the code. Please try again.");
        return;
      }

      const { data, error: activateError } = await withTimeout(
        supabase.rpc("renter_activate_trial", {
          p_store_name: storeName.trim(),
          p_category: category,
          p_device_id: deviceId,
          ...(isTrial ? {} : { p_plan_id: selectedPlan, p_reference: transferRef.trim() }),
        }),
        REQUEST_TIMEOUT_MS,
      );

      const rows = (data as unknown as rentersRow[] | null) ?? null;
      if (activateError || !rows || rows.length === 0) {
        const code = activateError?.message ?? "";
        setError(code.includes("DUPLICATE_STORE_NAME")
          ? "Store name already taken — please choose a different business name."
          : "Your email was verified but the store could not be created. Please try again.");
        return;
      }

      if (isTrial) {
        onPaid(rows[0].id);
      } else {
        setRenterId(rows[0].id);
        setStage("success");
      }
    } catch (err) {
      setError(err instanceof Error && err.message === "REQUEST_TIMEOUT"
        ? "The request timed out. Check your connection and try again."
        : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
      setProcessingLabel(null);
    }
  };

  const copyAccountNumber = () => {
    if (payout?.account_number) {
      navigator.clipboard.writeText(payout.account_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Paid plan: collect the transfer reference BEFORE signup so it is ready
  // when the store is created right after OTP verification.
  const proceedToPayment = () => {
    if (!selectedPlan) {
      setError("Please select a subscription plan first.");
      return;
    }
    setError("");
    setStage("payment");
  };

  const handleSuccess = () => onPaid(renterId);

  const payoutConfigured = payout && payout.bank_name && payout.account_number && payout.account_name;

  const inputClass = "w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-3">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              {stage === "plans"
                ? "Create Your Store Account"
                : stage === "otp"
                  ? "Verify Your Email"
                  : stage === "payment"
                    ? "Bank Transfer Payment"
                    : "Admin Access"}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 transition-colors hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4">
          {/* Registration form: account created only after valid email + password */}
          {stage === "plans" && (
            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">Store / Business Name</label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => { setStoreName(e.target.value); if (error.includes("Store name already taken")) setError(""); }}
                  placeholder="e.g. Ikenna-Tech Computers"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">Business Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                >
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">Email Address (required)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (error.includes("Email already registered")) setError(""); }}
                  placeholder="your@email.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">Create Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">Confirm Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={inputClass}
                />
              </div>

              <p className="text-center text-[11px] text-slate-500">Choose how you want to continue:</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SUBSCRIPTION_PLANS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => { setSelectedPlan((prev) => (prev === p.id ? "" : p.id)); setError(""); }}
                    className={`relative flex flex-col items-center gap-0.5 rounded-xl border-2 p-2.5 text-center transition-all ${
                      selectedPlan === p.id
                        ? "border-emerald-400 bg-emerald-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {selectedPlan === p.id && (
                      <span className="absolute right-1.5 top-1.5">
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      </span>
                    )}
                    <Calendar className={`h-4 w-4 ${selectedPlan === p.id ? "text-emerald-500" : "text-slate-400"}`} />
                    <p className="text-sm font-bold text-slate-800">{p.label}</p>
                    <p className="text-sm font-extrabold text-emerald-600">{formatNaira(p.price)}</p>
                    <p className="text-[10px] leading-tight text-slate-400">{p.description}</p>
                  </button>
                ))}
              </div>

              {error && (
                <p className="flex items-center gap-1.5 text-xs text-red-500"><AlertCircle className="h-3.5 w-3.5" />{error}</p>
              )}

              <button
                onClick={handleSignUp}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-emerald-400 bg-emerald-50 py-2.5 text-sm font-bold text-emerald-700 transition-all hover:bg-emerald-100 active:scale-[0.98] disabled:opacity-50"
              >
                <Gift className="h-4 w-4" /> {isTrial ? `Create Account & Start Free ${TRIAL_DAYS}-Day Trial` : "Create Account & Continue"}
              </button>
            </div>
          )}

          {/* Email OTP verification — the store is created only after this */}
          {stage === "otp" && (
            <div className="space-y-2.5">
              <div className="flex flex-col items-center py-2 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50">
                  <MailCheck className="h-6 w-6 text-emerald-600" />
                </div>
                <p className="mt-2 text-sm font-bold text-slate-800">Enter the 6-digit code</p>
                <p className="mt-1 text-xs text-slate-500">
                  We sent a verification code to <strong className="text-slate-700">{pendingEmail}</strong>.
                  Your store is created as soon as the code is confirmed.
                </p>
              </div>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={otp}
                onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); if (error) setError(""); }}
                placeholder="000000"
                autoFocus
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-center text-2xl font-extrabold tracking-[0.4em] text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
              {error && (
                <p className="flex items-center justify-center gap-1.5 text-xs text-red-500"><AlertCircle className="h-3.5 w-3.5" />{error}</p>
              )}
              <button
                onClick={handleVerifyOtp}
                disabled={busy || otp.trim().length < 6}
                className="w-full rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 py-2.5 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98] disabled:opacity-50"
              >
                {busy ? "Verifying..." : isTrial ? `Verify & Start Free ${TRIAL_DAYS}-Day Trial` : "Verify & Submit Payment"}
              </button>
              <p className="text-center text-[11px] text-slate-400">Didn't get the code? Check your spam folder or restart the signup.</p>
            </div>
          )}

          {/* Bank transfer instructions for paid plans (before signup) */}
          {stage === "payment" && (
            <div className="space-y-2.5">
              <button onClick={() => setStage("plans")} className="text-xs text-slate-400 hover:text-slate-600">← Back</button>

              <div className="rounded-xl bg-emerald-50 p-3 text-center">
                <p className="text-xs text-emerald-600">Selected plan:</p>
                <p className="text-lg font-extrabold text-emerald-700">{plan?.label} — {formatNaira(plan?.price ?? 0)}</p>
              </div>

              <div className="rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
                Transfer <strong>{formatNaira(plan?.price ?? 0)}</strong> to the developer's account below, then enter your transfer reference. Your account and store are created after you verify your email.
              </div>

              {payoutConfigured ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Developer's Receiving Account</p>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Account Name</span>
                      <span className="text-sm font-bold text-slate-700">{payout!.account_name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Bank</span>
                      <span className="text-sm font-bold text-slate-700">{payout!.bank_name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Account Number</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-800">{payout!.account_number}</span>
                        <button onClick={copyAccountNumber} className="text-emerald-600 hover:text-emerald-700" title="Copy account number">
                          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-700">
                  The developer hasn't configured their payout account yet. Please contact the platform developer to set up their bank details, then return to complete your payment.
                </div>
              )}

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <Upload className="h-3 w-3" /> Transfer Reference / Proof of Payment
                </label>
                <input
                  type="text"
                  value={transferRef}
                  onChange={(e) => setTransferRef(e.target.value)}
                  placeholder="e.g. TRX12345678 or transaction ID"
                  className={inputClass}
                />
                <p className="mt-1 text-[10px] text-slate-400">The developer will verify your transfer before granting paid access.</p>
              </div>

              {error && (
                <p className="flex items-center gap-1.5 text-xs text-red-500"><AlertCircle className="h-3.5 w-3.5" />{error}</p>
              )}

              <button
                onClick={() => { if (!transferRef.trim()) { setError("Please enter your transfer reference / proof of payment."); return; } setError(""); handleSignUp(); }}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 py-2.5 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98] disabled:opacity-50"
              >
                <Building2 className="h-4 w-4" /> Continue to Email Verification
              </button>
            </div>
          )}

          {/* Processing */}
          {stage === "processing" && (
            <div className="flex flex-col items-center py-8">
              <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
              <p className="mt-3 text-sm font-semibold text-slate-600">
                {processingLabel ?? "Submitting payment..."}
              </p>
              <p className="mt-1 text-xs text-slate-400">Please wait while we record your transaction.</p>
            </div>
          )}

          {/* Success (paid plans) */}
          {stage === "success" && (
            <div className="flex flex-col items-center py-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
                <Check className="h-8 w-8 text-amber-600" />
              </div>
              <p className="mt-4 text-lg font-bold text-slate-800">Payment Submitted!</p>
              <p className="mt-1 px-6 text-center text-xs text-slate-500">
                Your {plan?.label} subscription payment ({formatNaira(plan?.price ?? 0)}) has been recorded and your email is verified. The developer is now verifying your transfer. Once approved, you'll have full access to your dashboard.
              </p>
              <button onClick={handleSuccess} className="mt-6 w-full rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 py-2.5 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98]">
                Continue →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
