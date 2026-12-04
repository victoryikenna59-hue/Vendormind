import { useState } from "react";
import { Mail, KeyRound, Loader2, AlertCircle, Brain, ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = /^\d{6,8}$/;

export function CustomerSignInGate({ storeName }: { storeName: string }) {
  const [stage, setStage] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError("");
    setNotice("");
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    setBusy(true);
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: { shouldCreateUser: true },
    });
    setBusy(false);
    if (sendError) {
      setError("We could not send a code to that email. Please try again in a moment.");
      return;
    }
    setEmail(trimmed);
    setStage("code");
    setNotice(`We sent a 6-digit code to ${trimmed}.`);
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmed = code.trim();
    if (!CODE_PATTERN.test(trimmed)) {
      setError("Enter the code from your email.");
      return;
    }
    setBusy(true);
    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: trimmed,
      type: "email",
    });
    setBusy(false);
    if (verifyError || !data.session) {
      setError("That code is incorrect or has expired. Check your email or request a new code.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-emerald-50/30 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-500/30">
            <Brain className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Sign in to shop at {storeName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create an account or sign in with your email. No password needed.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60">
          {stage === "email" ? (
            <form onSubmit={sendCode} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(""); }}
                    placeholder="you@example.com"
                    autoFocus
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>
              {error && <p className="flex items-center gap-1.5 text-xs text-red-500"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98] disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? "Sending code..." : "Send me a code"}
              </button>
            </form>
          ) : (
            <form onSubmit={verifyCode} className="space-y-4">
              <button type="button" onClick={() => { setStage("email"); setCode(""); setError(""); setNotice(""); }} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
                <ArrowLeft className="h-3 w-3" /> Use a different email
              </button>
              {notice && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{notice}</p>}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">Verification code</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => { setCode(e.target.value.replace(/\D/g, "")); setError(""); }}
                    placeholder="123456"
                    autoFocus
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-center text-lg font-bold tracking-[0.5em] text-slate-800 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>
              {error && <p className="flex items-center gap-1.5 text-xs text-red-500"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98] disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? "Verifying..." : "Verify and continue"}
              </button>
              <button type="button" onClick={() => sendCode()} disabled={busy} className="w-full text-center text-xs text-slate-500 hover:text-emerald-600 disabled:opacity-50">
                Didn't get it? Send a new code
              </button>
            </form>
          )}
        </div>
        <p className="mt-4 text-center text-[11px] text-slate-400">Your email is used only to verify your account and receive order updates.</p>
      </div>
    </div>
  );
}
