import Link from "next/link";
import { CheckCircle2, Package, MapPin, CreditCard, ArrowRight } from "lucide-react";
import { getPaymentMethodLabel, type PaymentStatus } from "@/lib/payments";

export interface ReceiptItem {
  title: string;
  sku: string;
  size: string;
  color: string;
  quantity: number;
  unit_price_pkr: number;
}

export interface ReceiptOrder {
  order_number: string;
  customer_name: string;
  city: string;
  subtotal_pkr: number;
  shipping_pkr: number;
  total_pkr: number;
  payment_method: string;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  payment_account_title_snapshot?: string | null;
  payment_account_identifier_snapshot?: string | null;
  payment_instructions_snapshot?: string | null;
  status: string;
  created_at: string;
}

export interface ReceiptPaymentDetails {
  account_title: string;
  account_identifier: string;
  instructions: string;
}

export function OrderReceiptCard({
  order,
  items,
  paymentDetails,
}: {
  order: ReceiptOrder;
  items: ReceiptItem[];
  paymentDetails?: ReceiptPaymentDetails;
}) {
  return (
    <section className="overflow-hidden border border-[var(--line)] bg-[var(--surface-elevated)] shadow-[0_20px_60px_rgba(23,23,23,0.08)]">
      <div className="bg-[var(--ink)] px-6 py-8 text-white sm:px-9 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 border border-white/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
              <CheckCircle2 size={14} className="text-[#C5A58B]" />
              {order.status === "cancelled"
                ? "Order cancelled"
                : order.payment_status === "awaiting_verification"
                  ? "Order received · payment review pending"
                  : "Order successfully placed"}
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/50">
              Thank you for shopping with W-Style
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              {order.status === "cancelled"
                ? "Order cancelled"
                : order.payment_status === "awaiting_verification"
                  ? "Payment verification pending"
                  : "Order confirmed"}<span className="text-[var(--accent)]">.</span>
            </h2>
            <p className="mt-2 text-sm text-white/60">
              Your order number is {order.order_number}
            </p>
          </div>
          <div className="flex w-fit items-center gap-2 border border-white/20 bg-[var(--surface-elevated)]/5 px-4 py-3">
            <span className="h-2 w-2 rounded-full bg-[#C5A58B]" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {order.status}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-8 p-6 sm:p-9">
        <div className="grid grid-cols-1 gap-5 border-b border-[var(--line)] pb-7 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--bg)] text-[var(--accent)]">
              <Package size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
                Recipient
              </p>
              <p className="mt-1 text-sm font-bold text-[var(--ink)]">
                {order.customer_name}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--bg)] text-[var(--accent)]">
              <MapPin size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
                Delivery city
              </p>
              <p className="mt-1 text-sm font-bold text-[var(--ink)]">
                {order.city}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--bg)] text-[var(--accent)]">
              <CreditCard size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
                Payment method
              </p>
              <p className="mt-1 text-sm font-bold text-[var(--ink)]">
                {getPaymentMethodLabel(order.payment_method)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {order.payment_status === "due_on_delivery"
                  ? order.status === "delivered"
                    ? "Delivery complete · cash collection not yet recorded"
                    : "Pay when your parcel arrives"
                  : order.payment_status === "awaiting_verification"
                    ? `Awaiting owner verification${order.payment_reference ? ` · Ref: ${order.payment_reference}` : ""}`
                    : order.payment_status === "paid"
                      ? "Payment verified"
                      : order.payment_status === "rejected"
                        ? "Transfer not verified — contact the store"
                        : "Order cancelled"}
              </p>
            </div>
          </div>
        </div>

        {paymentDetails && order.payment_status === "awaiting_verification" && (
          <div className="space-y-2 border border-[var(--line)] bg-[var(--bg)] p-4">
            <p className="text-xs font-bold uppercase tracking-wider">Transfer sent to</p>
            <p className="text-sm font-semibold">{paymentDetails.account_title}</p>
            <p className="break-all font-mono text-sm">{paymentDetails.account_identifier}</p>
            {paymentDetails.instructions && <p className="text-xs leading-5 text-[var(--muted)]">{paymentDetails.instructions}</p>}
            <p className="text-xs leading-5 text-[var(--muted)]">Keep the transaction reference. The store owner verifies the payment before dispatch.</p>
          </div>
        )}

        <div>
          <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="text-xs font-black uppercase tracking-[0.18em] text-[var(--ink)]">
              Order summary
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              {items.length} {items.length === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="divide-y divide-[var(--surface-soft)]">
            {items.map((item, idx) => (
              <div
                key={`${item.sku}-${idx}`}
                className="flex flex-col justify-between gap-3 py-4 first:pt-0 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--ink)]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {item.color} · Size {item.size} · SKU {item.sku} · Qty {item.quantity}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-bold text-[var(--ink)]">
                  PKR {(item.unit_price_pkr * item.quantity).toLocaleString("en-PK")}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-[var(--line)] pt-5">
          <div className="ml-auto max-w-sm space-y-3">
            <div className="flex justify-between text-sm text-[var(--muted)]">
              <span>Subtotal</span>
              <span>PKR {order.subtotal_pkr.toLocaleString("en-PK")}</span>
            </div>
            <div className="flex justify-between text-sm text-[var(--muted)]">
              <span>Shipping</span>
              <span className={order.shipping_pkr === 0 ? "font-bold text-[#58734C]" : ""}>
                {order.shipping_pkr === 0
                  ? "FREE"
                  : `PKR ${order.shipping_pkr.toLocaleString("en-PK")}`}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--line)] pt-4">
              <span className="text-xs font-black uppercase tracking-wider text-[var(--ink)]">
                {order.payment_status === "due_on_delivery"
                  ? order.status === "delivered"
                    ? "Payment collection"
                    : "Collect on delivery"
                  : order.payment_status === "paid"
                    ? "Payment verified"
                    : "Order total"}
              </span>
              <span className="text-xl font-black tracking-tight text-[var(--ink)]">
                PKR {order.total_pkr.toLocaleString("en-PK")}
              </span>
            </div>
          </div>
        </div>

        <div className="border border-[var(--surface-soft)] bg-[var(--bg)] p-4 sm:p-5">
          <p className="text-sm font-bold text-[var(--ink)]">
            What happens next?
          </p>
          <p className="mt-1 text-xs leading-6 text-[var(--muted)]">
            {order.payment_status === "due_on_delivery"
              ? order.status === "delivered"
                ? "Delivery is marked complete, but cash collection has not been recorded by the store yet. Contact the store if you have already paid or need help."
                : "Keep your order number and checkout phone number handy to check delivery status. Pay the displayed amount when your parcel arrives."
              : order.payment_status === "awaiting_verification"
                ? "Keep your order number, checkout phone number, and transfer reference. The owner will verify the payment before dispatch."
                : "Keep your order number and checkout phone number handy to check the latest delivery status."}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/track-order?order=${encodeURIComponent(order.order_number)}`}
            className="group flex min-h-13 flex-1 items-center justify-center gap-2 bg-[var(--ink)] px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
          >
            Track order status
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/dashboard"
            className="flex min-h-13 flex-1 items-center justify-center border border-[var(--line-strong)] px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
          >
            View dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}