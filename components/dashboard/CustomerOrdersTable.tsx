import Link from "next/link";
import type { OrderSummary } from "@/types/store";
import { getPaymentMethodLabel } from "@/lib/payments";

function statusStyle(status: string) {
  switch (status.toLowerCase()) {
    case "delivered":
      return "border-emerald-700/30 bg-emerald-50 text-emerald-800";
    case "cancelled":
      return "border-red-700/30 bg-red-50 text-red-800";
    case "dispatched":
      return "border-blue-700/30 bg-blue-50 text-blue-800";
    case "confirmed":
      return "border-amber-700/30 bg-amber-50 text-amber-800";
    default:
      return "border-stone-400 bg-stone-100 text-stone-700";
  }
}

export function CustomerOrdersTable({ orders }: { orders: OrderSummary[] }) {
  if (orders.length === 0) {
    return (
      <div className="border border-[var(--line)] bg-[var(--surface)] px-6 py-12 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
          Your W-Style journey starts here
        </p>
        <h3 className="mt-3 text-2xl font-bold tracking-tight">
          No orders yet.
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
          Discover timeless menswear and find pieces made for your everyday style.
        </p>
        <Link href="/products" className="btn-primary mt-6 inline-flex">
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-widest text-[var(--muted)]">
          Order history
        </p>
        <span className="text-xs font-semibold text-[var(--muted)]">
          {orders.length} {orders.length === 1 ? "ORDER" : "ORDERS"}
        </span>
      </div>

      <div className="hidden overflow-x-auto border border-[var(--line)] bg-[var(--surface)] md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-[var(--line)] bg-[var(--stone)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
            <tr>
              <th className="px-5 py-4 font-semibold">Order</th>
              <th className="px-5 py-4 font-semibold">City</th>
              <th className="px-5 py-4 font-semibold">Payment</th>
              <th className="px-5 py-4 font-semibold">Total</th>
              <th className="px-5 py-4 font-semibold">Status</th>
              <th className="px-5 py-4 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {orders.map((order) => (
              <tr key={order.id} className="transition-colors hover:bg-[var(--stone)]/50">
                <td className="px-5 py-4 font-semibold">{order.order_number}</td>
                <td className="px-5 py-4 text-[var(--muted)]">{order.city}</td>
                <td className="px-5 py-4">
                  <p className="font-medium">{getPaymentMethodLabel(order.payment_method)}</p>
                  <p className="mt-1 text-[10px] capitalize text-[var(--muted)]">{order.payment_status.replaceAll("_", " ")}</p>
                </td>
                <td className="px-5 py-4 font-semibold tabular-nums">
                  PKR {order.total_pkr.toLocaleString("en-PK")}
                </td>
                <td className="px-5 py-4">
                  <span className={`inline-flex border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusStyle(order.status)}`}>
                    {order.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <Link
                    href={`/track-order?order=${encodeURIComponent(order.order_number)}`}
                    className="text-xs font-bold uppercase tracking-wider underline underline-offset-4 hover:text-[var(--accent)]"
                  >
                    Track Order
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {orders.map((order) => (
          <article key={order.id} className="border border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
                  Order number
                </p>
                <p className="mt-1 text-sm font-bold">{order.order_number}</p>
              </div>
              <span className={`inline-flex border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusStyle(order.status)}`}>
                {order.status}
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between gap-3 border-t border-[var(--line)] pt-3">
              <div>
                <p className="text-xs text-[var(--muted)]">{order.city}</p>
                <p className="mt-1 text-[10px] font-medium">{getPaymentMethodLabel(order.payment_method)} · {order.payment_status.replaceAll("_", " ")}</p>
                <p className="mt-1 text-sm font-bold tabular-nums">
                  PKR {order.total_pkr.toLocaleString("en-PK")}
                </p>
              </div>
              <Link
                href={`/track-order?order=${encodeURIComponent(order.order_number)}`}
                className="btn-primary px-4 py-2 text-xs"
              >
                Track Order
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}