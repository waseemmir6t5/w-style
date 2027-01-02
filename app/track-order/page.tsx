"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  PackageSearch,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";
import {
  OrderReceiptCard,
  type ReceiptItem,
  type ReceiptOrder,
} from "@/components/checkout/OrderReceiptCard";

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    order: ReceiptOrder;
    items: ReceiptItem[];
  } | null>(null);

  async function lookup(code: string, contactPhone: string) {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned || !contactPhone.trim()) {
      setError("Enter both the order number and the phone number used at checkout.");
      return;
    }

    setLoading(true);
    setError(null);
    setData(null);

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(cleaned)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: contactPhone.trim() }),
        cache: "no-store",
      });
      const json = await res.json();

      if (!res.ok || !json?.ok) {
        setError(json?.error || "No order found with that tracking code.");
        return;
      }

      const mappedItems: ReceiptItem[] = (json.items || []).map(
        (it: {
          title_snapshot?: string;
          title?: string;
          sku_snapshot?: string;
          sku?: string;
          size_snapshot?: string;
          size?: string;
          color_snapshot?: string;
          color?: string;
          quantity: number;
          unit_price_pkr: number;
        }) => ({
          title: it.title_snapshot ?? it.title ?? "Item",
          sku: it.sku_snapshot ?? it.sku ?? "",
          size: it.size_snapshot ?? it.size ?? "",
          color: it.color_snapshot ?? it.color ?? "",
          quantity: it.quantity,
          unit_price_pkr: it.unit_price_pkr,
        })
      );

      setData({ order: json.order, items: mappedItems });
    } catch {
      setError("Could not reach order tracking service.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("order");

    if (q) {
      queueMicrotask(() => {
        setOrderNumber(q.toUpperCase());
      });
    }
  }, []);

  return (
    <main className="min-h-[70vh] bg-[var(--bg)]">
      <div className="container-store mx-auto max-w-3xl space-y-8 py-9 sm:py-14">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
        >
          <ArrowLeft size={15} />
          Continue shopping
        </Link>

        <header className="space-y-4 border-b border-[var(--line-strong)] pb-7">
          <div className="flex h-12 w-12 items-center justify-center bg-[var(--ink)] text-[var(--bg)]">
            <PackageSearch size={23} />
          </div>
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">
              W-Style / Order Support
            </p>
            <h1 className="text-3xl font-black tracking-tight text-[var(--ink)] sm:text-4xl">
              Track your order<span className="text-[var(--accent)]">.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)]">
              Enter your order number and the phone number used at checkout to
              check your order and payment status.
            </p>
          </div>
        </header>

        <section className="border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[var(--bg)] text-[var(--accent)]">
              <Search size={19} />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-[var(--ink)]">
                Find your order
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Use the order number from your confirmation and the same phone number entered at checkout.
              </p>
            </div>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void lookup(orderNumber, phone);
            }}
            className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
          >
            <label htmlFor="tracking-code" className="sr-only">
              Order tracking code
            </label>
            <input
              id="tracking-code"
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="WS-123456"
              autoComplete="off"
              className="min-h-12 min-w-0 flex-1 border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-4 text-sm font-semibold uppercase tracking-wider text-[var(--ink)] outline-none transition-colors placeholder:font-normal placeholder:tracking-normal placeholder:text-[var(--subtle)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
            />
            <label htmlFor="tracking-phone" className="sr-only">
              Phone number used at checkout
            </label>
            <input
              id="tracking-phone"
              type="tel"
              required
              maxLength={30}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Phone used at checkout"
              autoComplete="tel"
              className="min-h-12 min-w-0 border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-4 text-sm font-semibold text-[var(--ink)] outline-none transition-colors placeholder:font-normal placeholder:text-[var(--subtle)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={loading || !orderNumber.trim() || !phone.trim()}
              className="inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--ink)] px-7 text-xs font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Checking...
                </>
              ) : (
                <>
                  Track order
                  <Search size={15} />
                </>
              )}
            </button>
          </form>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              <PackageSearch size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}
        </section>

        {data && (
          <section aria-live="polite">
            <OrderReceiptCard
              order={data.order}
              items={data.items}
              paymentDetails={data.order.payment_account_title_snapshot && data.order.payment_account_identifier_snapshot
                ? {
                    account_title: data.order.payment_account_title_snapshot,
                    account_identifier: data.order.payment_account_identifier_snapshot,
                    instructions: data.order.payment_instructions_snapshot ?? "",
                  }
                : undefined}
            />
          </section>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-3 border border-[var(--line-strong)] bg-[#EEE9DF] p-4">
            <Truck size={19} className="mt-0.5 shrink-0 text-[var(--accent)]" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                Nationwide delivery
              </p>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                Follow your order as it moves through delivery.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 border border-[var(--line-strong)] bg-[#EEE9DF] p-4">
            <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[var(--accent)]" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                Payment status
              </p>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                Track whether your payment is due on delivery or awaiting store verification.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}