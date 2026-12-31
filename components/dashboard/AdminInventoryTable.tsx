"use client";

import { useState } from "react";

export interface AdminVariantRow {
  variant_id: number;
  sku: string;
  size: string;
  color: string;
  stock_qty: number;
  product_id: number;
  slug: string;
  title: string;
  price_pkr: number;
  is_active: boolean;
  category_name: string | null;
}

export interface AdminOrderRow {
  id: number;
  order_number: string;
  customer_name: string;
  phone: string;
  city: string;
  address: string;
  total_pkr: number;
  status: "pending" | "confirmed" | "dispatched" | "delivered" | "cancelled";
  created_at: string;
}

const ORDER_STATUSES: AdminOrderRow["status"][] = [
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
];

export function AdminInventoryTable({
  initialOrders,
  initialVariants,
}: {
  initialOrders: AdminOrderRow[];
  initialVariants: AdminVariantRow[];
}) {
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [variants, setVariants] = useState<AdminVariantRow[]>(initialVariants);
  const [stockDrafts, setStockDrafts] = useState<Record<number, number>>(() => {
    const map: Record<number, number> = {};
    for (const v of initialVariants) map[v.variant_id] = v.stock_qty;
    return map;
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function updateOrderStatus(orderId: number, status: AdminOrderRow["status"]) {
    const key = `order-${orderId}`;
    setBusyId(key);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId, status }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setMessage(data?.error || "Failed to update order status.");
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      setMessage(`Order #${data.order?.order_number || orderId} marked as ${status}.`);
    } finally {
      setBusyId(null);
    }
  }

  async function saveStock(variantId: number) {
    const qty = Number(stockDrafts[variantId]);
    if (!Number.isInteger(qty) || qty < 0) {
      setMessage("Stock quantity must be 0 or greater.");
      return;
    }
    const key = `var-${variantId}`;
    setBusyId(key);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant_id: variantId, stock_qty: qty }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setMessage(data?.error || "Failed to update stock.");
        return;
      }
      setVariants((prev) =>
        prev.map((v) => (v.variant_id === variantId ? { ...v, stock_qty: qty } : v))
      );
      setMessage(`Updated stock for ${data.variant?.sku || variantId} to ${qty}.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-12">
      {message && (
        <div className="border border-[#171717]/20 bg-[#F4F0E8] px-4 py-3 text-sm font-medium text-[#171717]">
          {message}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6A655E]">Order management</p><h2 className="mt-1 text-xl font-bold tracking-tight text-[#171717]">COD Orders Queue</h2></div><span className="border border-[#E9E5DC] bg-[#F4F0E8] px-3 py-1.5 text-xs font-semibold">{orders.length} Orders</span></div>
        <div className="overflow-x-auto border border-[#E9E5DC] bg-white shadow-sm">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="border-b border-[#E9E5DC] bg-[#F4F0E8] text-[10px] uppercase tracking-wider text-[#6A655E]">
              <tr>
                <th className="px-4 py-4">Order</th>
                <th className="px-4 py-4">Customer</th>
                <th className="px-4 py-4">City</th>
                <th className="px-4 py-4">Total</th>
                <th className="px-4 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E5DC]">
              {orders.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-[#F4F0E8]/60">
                  <td className="px-4 py-4 font-semibold">{o.order_number}</td>
                  <td className="px-4 py-4">
                    <p className="font-medium">{o.customer_name}</p>
                    <p className="text-xs text-[#5b6168]">{o.phone}</p>
                  </td>
                  <td className="px-4 py-4 text-xs text-[#5b6168]">{o.city}</td>
                  <td className="px-4 py-4 font-medium">PKR {o.total_pkr.toLocaleString()}</td>
                  <td className="px-4 py-4">
                    <select
                      disabled={busyId === `order-${o.id}`}
                      value={o.status}
                      onChange={(e) =>
                        void updateOrderStatus(o.id, e.target.value as AdminOrderRow["status"])
                      }
                      className="min-w-[125px] border border-[#E9E5DC] bg-white px-3 py-2 text-xs font-semibold uppercase outline-none transition focus:border-[#171717] disabled:cursor-wait disabled:opacity-50"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6A655E]">Inventory management</p><h2 className="mt-1 text-xl font-bold tracking-tight text-[#171717]">Variant Stock Control</h2></div><span className="border border-[#E9E5DC] bg-[#F4F0E8] px-3 py-1.5 text-xs font-semibold">{variants.length} Variants</span></div>
        <div className="overflow-x-auto border border-[#E9E5DC] bg-white shadow-sm">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="border-b border-[#E9E5DC] bg-[#F4F0E8] text-[10px] uppercase tracking-wider text-[#6A655E]">
              <tr>
                <th className="px-4 py-4">SKU</th>
                <th className="px-4 py-4">Product</th>
                <th className="px-4 py-4">Variant</th>
                <th className="px-4 py-4">Stock Qty</th>
                <th className="px-4 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E5DC]">
              {variants.map((v) => (
                <tr key={v.variant_id} className="transition-colors hover:bg-[#F4F0E8]/60">
                  <td className="px-4 py-4 font-mono text-xs">{v.sku}</td>
                  <td className="px-4 py-4 font-medium">{v.title}</td>
                  <td className="px-4 py-4 text-xs text-[#5b6168]">
                    {v.color} · {v.size}
                  </td>
                  <td className="px-4 py-4">
                    <input
                      type="number"
                      min={0}
                      value={stockDrafts[v.variant_id] ?? v.stock_qty}
                      onChange={(e) =>
                        setStockDrafts((prev) => ({
                          ...prev,
                          [v.variant_id]: Number(e.target.value),
                        }))
                      }
                      className="w-24 border border-[#E9E5DC] bg-white px-3 py-2 text-sm tabular-nums outline-none transition focus:border-[#171717]"
                    />
                  </td>
                  <td className="px-4 py-4 text-right">
                    <button
                      type="button"
                      disabled={busyId === `var-${v.variant_id}`}
                      onClick={() => void saveStock(v.variant_id)}
                      className="btn-secondary px-4 py-2 text-xs font-semibold transition-opacity disabled:cursor-wait disabled:opacity-50"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}