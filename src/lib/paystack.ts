interface PaystackHandler {
  open?: () => void;
  close?: () => void;
}

interface PaystackNewTransactionOptions {
  key: string;
  email: string;
  amount: number;
  currency?: string;
  ref?: string;
  metadata?: Record<string, unknown>;
  onSuccess?: (transaction: { reference: string }) => void;
  onLoad?: (response: unknown) => void;
  onCancel?: () => void;
  onError?: (error: { message: string }) => void;
}

interface PaystackConstructor {
  new (): {
    newTransaction: (options: PaystackNewTransactionOptions) => PaystackHandler;
  };
}

declare global {
  interface Window {
    PaystackPop?: PaystackConstructor;
  }
}

export function loadPaystackScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.PaystackPop) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://js.paystack.co/v2/inline.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Paystack")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v2/inline.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Paystack"));
    document.body.appendChild(script);
  });
}

export function startPaystackCheckout(options: PaystackNewTransactionOptions): PaystackHandler | null {
  if (!window.PaystackPop) return null;
  const pop = new window.PaystackPop();
  return pop.newTransaction(options);
}
