"use client";

import { useEffect, useState } from "react";
import { Building2, CircleAlert, CreditCard, ShieldCheck, Wallet } from "lucide-react";
import { TRANSFER_METHODS, type TransferMethodCode } from "@/lib/payments";

type PaymentSetting = {
  method_code: TransferMethodCode;
  is_enabled: boolean;
  account_title: string;
  account_identifier: string;
  instructions: string;
};

const icons = {
  bank_transfer: Building2,
  easypaisa: Wallet,
  nayapay: Wallet,
  jazzcash: Wallet,
  sadapay: CreditCard,
} satisfies Record<TransferMethodCode, typeof Building2>;

function emptySettings(): PaymentSetting[] {
  return TRANSFER_METHODS.map(({ code }) => ({
    method_code: code,
    is_enabled: false,
    account_title: "",
    account_identifier: "",
    instructions: "",
  }));
}

export function AdminPaymentMethodsManager() {
  const [methods, setMethods] = useState<PaymentSetting[]>(emptySettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadSettings() {
      try {
        const response = await fetch("/api/admin/payment-methods", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await response.json() as {
          ok?: boolean;
          methods?: PaymentSetting[];
          error?: string;
        };
        if (!response.ok || data.ok !== true || !Array.isArray(data.methods)) {
          throw new Error(data.error || "Could not load payment settings.");
        }
        setMethods(data.methods);
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") {
          setError(caught.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadSettings();
    return () => controller.abort();
  }, []);

  function updateMethod(code: TransferMethodCode, patch: Partial<PaymentSetting>) {
    setMethods((current) => current.map((method) =>
      method.method_code === code ? { ...method, ...patch } : method
    ));
    setError("");
    setNotice("");
  }

  async function saveSettings() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/payment-methods", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ methods }),
      });
      const data = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || data.ok !== true) {
        throw new Error(data.error || "Payment settings could not be saved.");
      }
      setNotice("Payment settings saved. Enabled account details will appear at checkout.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Payment settings could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <p className="store-eyebrow">Admin / Payments</p>
        <h2 className="text-2xl font-semibold">Payment methods</h2>
        <p className="max-w-3xl text-sm leading-6 text-[var(--muted)]">
          Configure store-owned receiving accounts. Customers can see enabled account details and submit a transfer reference; the owner must verify each payment in the bank or wallet before dispatch.
        </p>
      </header>

      <div className="flex items-start gap-3 border border-amber-900/20 bg-amber-50 p-4 text-sm text-amber-950">
        <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>Never enter banking passwords, PINs, OTPs, API secrets, or customer credentials here. Only enter the receiving account title, IBAN/account number, or merchant wallet number intended for customers.</p>
      </div>

      {notice && <p role="status" className="border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="border border-red-800/20 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p>}
      {loading && <p className="text-sm text-[var(--muted)]" aria-live="polite">Loading payment settings…</p>}

      {!loading && (
        <div className="space-y-4">
          {methods.map((method) => {
            const metadata = TRANSFER_METHODS.find(({ code }) => code === method.method_code);
            const Icon = icons[method.method_code];
            return (
              <article key={method.method_code} className="space-y-4 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center border border-[var(--line)] bg-[var(--surface)]">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-semibold">{metadata?.label ?? method.method_code}</h3>
                      <p className="text-xs text-[var(--muted)]">{metadata?.accountHint}</p>
                    </div>
                  </div>
                  <label className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={method.is_enabled}
                      onChange={(event) => updateMethod(method.method_code, { is_enabled: event.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Enable at checkout
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-2 text-xs font-semibold">
                    Account / merchant title
                    <input
                      value={method.account_title}
                      onChange={(event) => updateMethod(method.method_code, { account_title: event.target.value })}
                      maxLength={160}
                      className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface)] px-3 text-sm font-normal"
                      placeholder="Name shown by your bank or wallet"
                    />
                  </label>
                  <label className="space-y-2 text-xs font-semibold">
                    IBAN / account / wallet number
                    <input
                      value={method.account_identifier}
                      onChange={(event) => updateMethod(method.method_code, { account_identifier: event.target.value })}
                      maxLength={160}
                      className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface)] px-3 text-sm font-normal"
                      placeholder="Use a store-owned receiving account"
                    />
                  </label>
                </div>
                <label className="block space-y-2 text-xs font-semibold">
                  Customer instructions (optional)
                  <textarea
                    value={method.instructions}
                    onChange={(event) => updateMethod(method.method_code, { instructions: event.target.value })}
                    maxLength={500}
                    rows={2}
                    className="w-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm font-normal"
                    placeholder="Transfer the exact order total and enter the transaction reference at checkout."
                  />
                </label>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
        <p className="inline-flex items-center gap-2 text-xs text-[var(--muted)]">
          <ShieldCheck size={15} aria-hidden="true" />
          Changes require the single owner admin session.
        </p>
        <button type="button" onClick={() => void saveSettings()} disabled={loading || saving} className="btn-primary min-h-11 px-5 disabled:cursor-wait disabled:opacity-50">
          {saving ? "Saving…" : "Save payment settings"}
        </button>
      </div>
    </section>
  );
}
