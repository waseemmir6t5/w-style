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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    order: ReceiptOrder;
    items: ReceiptItem[];
  } | null>(null);

  async function lookup(code: string) {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;

    setLoading(true);
    setError(null);
    setData(null);

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(cleaned)}`, {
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
        void lookup(q);
      });
    }
  }, []);

  return (
    <main className="min-h-[70vh] bg-[#F4F0E8]">
      <div className="container-store mx-auto max-w-3xl space-y-8 py-9 sm:py-14">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6A655E] transition-colors hover:text-[#A52B32]"
        >
          <ArrowLeft size={15} />
          Continue shopping
        </Link>

        <header className="space-y-4 border-b border-[#D8D1C5] pb-7">
          <div className="flex h-12 w-12 items-center justify-center bg-[#171717] text-[#F4F0E8]">
            <PackageSearch size={23} />
          </div>
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.25em] text-[#A52B32]">
              W-Style / Order Support
            </p>
            <h1 className="text-3xl font-black tracking-tight text-[#171717] sm:text-4xl">
              Track your order<span className="text-[#A52B32]">.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#6A655E]">
              Enter your order tracking code to check the latest status of your
              Cash on Delivery order.
            </p>
          </div>
        </header>

        <section className="border border-[#D8D1C5] bg-[#FFFDF8] p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#F4F0E8] text-[#A52B32]">
              <Search size={19} />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-[#171717]">
                Find your order
              </h2>
              <p className="mt-1 text-xs text-[#6A655E]">
                Your tracking code is available in your order confirmation.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void lookup(orderNumber);
            }}
            className="flex flex-col gap-3 sm:flex-row"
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
              className="min-h-12 min-w-0 flex-1 border border-[#D8D1C5] bg-white px-4 text-sm font-semibold uppercase tracking-wider text-[#171717] outline-none transition-colors placeholder:font-normal placeholder:tracking-normal placeholder:text-[#A29B90] focus:border-[#A52B32] focus:ring-1 focus:ring-[#A52B32]"
            />
            <button
              type="submit"
              disabled={loading || !orderNumber.trim()}
              className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#171717] px-7 text-xs font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#A52B32] disabled:cursor-not-allowed disabled:opacity-50"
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
            <OrderReceiptCard order={data.order} items={data.items} />
          </section>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-3 border border-[#D8D1C5] bg-[#EEE9DF] p-4">
            <Truck size={19} className="mt-0.5 shrink-0 text-[#A52B32]" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                Nationwide delivery
              </p>
              <p className="mt-1 text-xs leading-5 text-[#6A655E]">
                Follow your order as it moves through delivery.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 border border-[#D8D1C5] bg-[#EEE9DF] p-4">
            <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#A52B32]" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                Cash on delivery
              </p>
              <p className="mt-1 text-xs leading-5 text-[#6A655E]">
                Pay when your order arrives at your doorstep.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}