import { useState } from "react";
import { ChevronLeft, ChevronRight, X, Sparkles, type LucideIcon } from "lucide-react";

export interface TourStep {
  title: string;
  body: string;
  icon: LucideIcon;
}

export function tourStorageKey(role: "customer" | "renter", userKey: string): string {
  return `vendormind_tour_${role}_${userKey}`;
}

export function hasSeenTour(storageKey: string): boolean {
  return localStorage.getItem(storageKey) === "done";
}

export function ShowMeAround({
  steps,
  storageKey,
  onClose,
}: {
  steps: TourStep[];
  storageKey: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const isLast = index === steps.length - 1;
  const Icon = step.icon;

  const finish = () => {
    localStorage.setItem(storageKey, "done");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-label="Show me around" className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-bold text-white">Show Me Around</span>
          </div>
          <button onClick={finish} className="text-slate-400 transition-colors hover:text-white" aria-label="Skip tour">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div key={index} className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
              <Icon className="h-7 w-7 text-emerald-600" />
            </div>
            <p className="text-lg font-extrabold text-slate-900">{step.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">{step.body}</p>
          </div>

          <div className="mt-6 flex items-center justify-center gap-1.5" aria-hidden>
            {steps.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-emerald-500" : "w-1.5 bg-slate-200"}`} />
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              className="flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 transition-colors hover:bg-slate-100 disabled:invisible"
            >
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <button
              onClick={() => (isLast ? finish() : setIndex((i) => i + 1))}
              className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98]"
            >
              {isLast ? "Got it" : "Next"} {!isLast && <ChevronRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
