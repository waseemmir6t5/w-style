"use client";

import { useEffect, useState } from "react";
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
    <div className="container-store py-12 max-w-2xl space-y-6">
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[#5b6168]">
          Order Status
        </p>
        <h1 className="text-3xl font-bold tracking-tight">
          Track Your COD Order
        </h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookup(orderNumber);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="WS-123456"
          className="flex-1 border border-[#e5e5e0] px-4 py-2.5 text-sm uppercase outline-none focus:border-[#123c32]"
        />
        <button type="submit" disabled={loading} className="btn-primary px-6">
          {loading ? "Checking..." : "Track"}
        </button>
      </form>

      {error && (
        <div role="alert" className="p-3 text-xs bg-red-50 border border-red-200 text-red-800">
          {error}
        </div>
      )}

      {data && <OrderReceiptCard order={data.order} items={data.items} />}
    </div>
  );
}