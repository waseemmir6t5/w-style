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
    <div className="space-y-10">
      {message && (
        <div className="p-3 text-xs bg-[#f7f7f5] border border-[#123c32] text-[#123c32]">
          {message}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">COD Orders Queue ({orders.length})</h2>
        <div className="overflow-x-auto border border-[#e5e5e0]">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-[#f7f7f5] border-b border-[#e5e5e0] text-xs uppercase text-[#5b6168]">
              <tr>
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e5e0]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 px-4 font-semibold">{o.order_number}</td>
                  <td className="py-3 px-4">
                    <p className="font-medium">{o.customer_name}</p>
                    <p className="text-xs text-[#5b6168]">{o.phone}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#5b6168]">{o.city}</td>
                  <td className="py-3 px-4 font-medium">PKR {o.total_pkr.toLocaleString()}</td>
                  <td className="py-3 px-4">
                    <select
                      disabled={busyId === `order-${o.id}`}
                      value={o.status}
                      onChange={(e) =>
                        void updateOrderStatus(o.id, e.target.value as AdminOrderRow["status"])
                      }
                      className="border border-[#e5e5e0] bg-white px-2.5 py-1.5 text-xs uppercase"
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

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Variant Stock Control ({variants.length})</h2>
        <div className="overflow-x-auto border border-[#e5e5e0]">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-[#f7f7f5] border-b border-[#e5e5e0] text-xs uppercase text-[#5b6168]">
              <tr>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Variant</th>
                <th className="py-3 px-4">Stock Qty</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e5e0]">
              {variants.map((v) => (
                <tr key={v.variant_id}>
                  <td className="py-3 px-4 font-mono text-xs">{v.sku}</td>
                  <td className="py-3 px-4 font-medium">{v.title}</td>
                  <td className="py-3 px-4 text-xs text-[#5b6168]">
                    {v.color} · {v.size}
                  </td>
                  <td className="py-3 px-4">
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
                      className="w-24 border border-[#e5e5e0] px-2.5 py-1 text-sm"
                    />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      disabled={busyId === `var-${v.variant_id}`}
                      onClick={() => void saveStock(v.variant_id)}
                      className="btn-secondary py-1.5 px-3 text-xs"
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