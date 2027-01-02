"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  getPaymentMethodLabel,
  type PaymentStatus,
} from "@/lib/payments";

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
  payment_method: string;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  payment_account_title_snapshot: string | null;
  payment_account_identifier_snapshot: string | null;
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
  demoMode = false,
}: {
  initialOrders: AdminOrderRow[];
  initialVariants: AdminVariantRow[];
  demoMode?: boolean;
}) {
  const [demoOrderStatuses, setDemoOrderStatuses] = useState<Record<number, AdminOrderRow["status"]>>({});
  const [demoPaymentStatuses, setDemoPaymentStatuses] = useState<Record<number, PaymentStatus>>({});
  const [demoStockQuantities, setDemoStockQuantities] = useState<Record<number, number>>({});
  const [stockDrafts, setStockDrafts] = useState<Record<number, number>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();
  const orders = demoMode
    ? initialOrders.map((order) => ({
        ...order,
        status: demoOrderStatuses[order.id] ?? order.status,
        payment_status: demoPaymentStatuses[order.id] ?? order.payment_status,
      }))
    : initialOrders;
  const variants = demoMode
    ? initialVariants.map((variant) => ({
        ...variant,
        stock_qty: demoStockQuantities[variant.variant_id] ?? variant.stock_qty,
      }))
    : initialVariants;

  async function updateOrderStatus(orderId: number, status: AdminOrderRow["status"]) {
    const key = `order-${orderId}`;
    setBusyId(key);
    setMessage(null);
    if (demoMode) {
      const order = orders.find((item) => item.id === orderId);
      setDemoOrderStatuses((current) => ({ ...current, [orderId]: status }));
      setMessage(`Sample order ${order?.order_number ?? orderId} updated in this preview only.`);
      setBusyId(null);
      return;
    }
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
      setMessage(`Order #${data.order?.order_number || orderId} marked as ${status}.`);
      router.refresh();
    } catch {
      setMessage("Could not reach the order service. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function decidePayment(order: AdminOrderRow, decision: "verify" | "reject") {
    if (
      decision === "verify" &&
      !window.confirm(
        order.payment_method === "COD"
          ? "Confirm that cash was received for this delivered order."
          : "Confirm that the transfer has cleared in the bank or wallet before verifying this payment."
      )
    ) {
      return;
    }
    if (
      decision === "reject" &&
      !window.confirm("Reject this transfer and cancel the order? Reserved stock will be released.")
    ) {
      return;
    }
    const key = `payment-${order.id}`;
    setBusyId(key);
    setMessage(null);
    if (demoMode) {
      setDemoPaymentStatuses((current) => ({
        ...current,
        [order.id]: decision === "verify" ? "paid" : "rejected",
      }));
      setDemoOrderStatuses((current) => ({
        ...current,
        [order.id]: decision === "verify"
          ? order.payment_method === "COD" ? order.status : "confirmed"
          : "cancelled",
      }));
      setMessage(`Sample payment ${decision === "verify" ? "verified" : "rejected"} in this preview only.`);
      setBusyId(null);
      return;
    }
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: order.id, payment_decision: decision }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setMessage(data?.error || "Failed to update payment status.");
        return;
      }
      setMessage(`Payment for ${data.order?.order_number || order.order_number} ${decision === "verify" ? "verified" : "rejected"}.`);
      router.refresh();
    } catch {
      setMessage("Could not reach the order service. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function saveStock(variantId: number) {
    const currentVariant = variants.find((variant) => variant.variant_id === variantId);
    const qty = Number(stockDrafts[variantId] ?? currentVariant?.stock_qty);
    if (!Number.isInteger(qty) || qty < 0) {
      setMessage("Stock quantity must be 0 or greater.");
      return;
    }
    const key = `var-${variantId}`;
    setBusyId(key);
    setMessage(null);
    if (demoMode) {
      const variant = currentVariant;
      setDemoStockQuantities((current) => ({ ...current, [variantId]: qty }));
      setMessage(`Sample stock for ${variant?.sku ?? variantId} updated locally to ${qty}.`);
      setBusyId(null);
      return;
    }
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
      setMessage(`Updated stock for ${data.variant?.sku || variantId} to ${qty}.`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-12">
      {message && (
        <div className="border border-[var(--ink)]/20 bg-[var(--bg)] px-4 py-3 text-sm font-medium text-[var(--ink)]">
          {message}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">Order management</p><h2 className="mt-1 text-xl font-bold tracking-tight text-[var(--ink)]">Orders & Payments</h2></div><span className="border border-[var(--surface-soft)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">{orders.length} Orders</span></div>
        <div className="overflow-x-auto border border-[var(--surface-soft)] bg-[var(--surface-elevated)] shadow-sm">
          <table className="w-full min-w-[980px] border-collapse text-left text-sm">
            <thead className="border-b border-[var(--surface-soft)] bg-[var(--bg)] text-[10px] uppercase tracking-wider text-[var(--muted)]">
              <tr>
                <th className="px-4 py-4">Order</th>
                <th className="px-4 py-4">Customer</th>
                <th className="px-4 py-4">City</th>
                <th className="px-4 py-4">Total</th>
                <th className="px-4 py-4">Payment</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-4 py-4">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--surface-soft)]">
              {orders.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-[var(--bg)]/60">
                  <td className="px-4 py-4 font-semibold">{o.order_number}</td>
                  <td className="px-4 py-4">
                    <p className="font-medium">{o.customer_name}</p>
                    <p className="text-xs text-[#5b6168]">{o.phone}</p>
                  </td>
                  <td className="px-4 py-4 text-xs text-[#5b6168]">{o.city}</td>
                  <td className="px-4 py-4 font-medium">PKR {o.total_pkr.toLocaleString()}</td>
                  <td className="px-4 py-4">
                    <p className="font-semibold">{getPaymentMethodLabel(o.payment_method)}</p>
                    <p className="mt-1 text-[10px] capitalize text-[var(--muted)]">{o.payment_status.replace(/_/g, " ")}</p>
                    {o.payment_reference && <p className="mt-1 break-all font-mono text-[10px]">Ref: {o.payment_reference}</p>}
                    {o.payment_status === "awaiting_verification" && o.payment_account_identifier_snapshot && (
                      <p className="mt-1 break-all text-[10px] text-[var(--muted)]">To: {o.payment_account_title_snapshot} · {o.payment_account_identifier_snapshot}</p>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <select
                      disabled={busyId === `order-${o.id}` || o.status === "cancelled"}
                      value={o.status}
                      onChange={(e) =>
                        void updateOrderStatus(o.id, e.target.value as AdminOrderRow["status"])
                      }
                      className="min-w-[125px] border border-[var(--surface-soft)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold uppercase outline-none transition focus:border-[var(--ink)] disabled:cursor-wait disabled:opacity-50"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option
                          key={st}
                          value={st}
                          disabled={
                            (o.payment_method !== "COD" &&
                              o.payment_status !== "paid" &&
                              ["confirmed", "dispatched", "delivered"].includes(st)) ||
                            (["dispatched", "delivered"].includes(o.status) && st === "cancelled")
                          }
                        >
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-4">
                    {o.payment_status === "awaiting_verification" ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === `payment-${o.id}`}
                          onClick={() => void decidePayment(o, "verify")}
                          title="Verify only after confirming cleared funds directly in the bank or wallet."
                          className="border border-emerald-800/30 bg-emerald-50 px-3 py-2 text-[10px] font-bold uppercase text-emerald-900 disabled:opacity-50"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `payment-${o.id}`}
                          onClick={() => void decidePayment(o, "reject")}
                          title="Rejecting cancels the order and releases reserved stock."
                          className="border border-red-800/30 bg-red-50 px-3 py-2 text-[10px] font-bold uppercase text-red-900 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    ) : o.payment_method === "COD" &&
                      o.payment_status === "due_on_delivery" &&
                      o.status === "delivered" ? (
                      <button
                        type="button"
                        disabled={busyId === `payment-${o.id}`}
                        onClick={() => void decidePayment(o, "verify")}
                        className="border border-emerald-800/30 bg-emerald-50 px-3 py-2 text-[10px] font-bold uppercase text-emerald-900 disabled:opacity-50"
                      >
                        Confirm cash
                      </button>
                    ) : (
                      <span className="text-xs text-[var(--muted)]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">Inventory management</p><h2 className="mt-1 text-xl font-bold tracking-tight text-[var(--ink)]">Variant Stock Control</h2></div><span className="border border-[var(--surface-soft)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">{variants.length} Variants</span></div>
        <div className="overflow-x-auto border border-[var(--surface-soft)] bg-[var(--surface-elevated)] shadow-sm">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="border-b border-[var(--surface-soft)] bg-[var(--bg)] text-[10px] uppercase tracking-wider text-[var(--muted)]">
              <tr>
                <th className="px-4 py-4">SKU</th>
                <th className="px-4 py-4">Product</th>
                <th className="px-4 py-4">Variant</th>
                <th className="px-4 py-4">Stock Qty</th>
                <th className="px-4 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--surface-soft)]">
              {variants.map((v) => (
                <tr key={v.variant_id} className="transition-colors hover:bg-[var(--bg)]/60">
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
                      className="w-24 border border-[var(--surface-soft)] bg-[var(--surface-elevated)] px-3 py-2 text-sm tabular-nums outline-none transition focus:border-[var(--ink)]"
                    />
                  </td>
                  <td className="px-4 py-4 text-right">
                    <button
                      type="button"
                      disabled={busyId === `var-${v.variant_id}`}
                      onClick={() => void saveStock(v.variant_id)}
                      className="btn-secondary px-4 py-2 text-xs font-semibold transition-opacity disabled:cursor-wait disabled:opacity-50"
                    >
                      {demoMode ? "Apply preview" : "Save"}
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