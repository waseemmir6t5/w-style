import Link from "next/link";
import { CheckCircle2, Package, MapPin, CreditCard, ArrowRight } from "lucide-react";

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
  status: string;
  created_at: string;
}

export function OrderReceiptCard({
  order,
  items,
}: {
  order: ReceiptOrder;
  items: ReceiptItem[];
}) {
  return (
    <section className="overflow-hidden border border-[#DDD7CC] bg-[#FFFDF8] shadow-[0_20px_60px_rgba(23,23,23,0.08)]">
      <div className="bg-[#171717] px-6 py-8 text-white sm:px-9 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 border border-white/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
              <CheckCircle2 size={14} className="text-[#C5A58B]" />
              Order successfully placed
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/50">
              Thank you for shopping with W-Style
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Order confirmed<span className="text-[#A52B32]">.</span>
            </h2>
            <p className="mt-2 text-sm text-white/60">
              Your order number is {order.order_number}
            </p>
          </div>
          <div className="flex w-fit items-center gap-2 border border-white/20 bg-white/5 px-4 py-3">
            <span className="h-2 w-2 rounded-full bg-[#C5A58B]" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {order.status}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-8 p-6 sm:p-9">
        <div className="grid grid-cols-1 gap-5 border-b border-[#DDD7CC] pb-7 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#F4F0E8] text-[#A52B32]">
              <Package size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8A8177]">
                Recipient
              </p>
              <p className="mt-1 text-sm font-bold text-[#171717]">
                {order.customer_name}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#F4F0E8] text-[#A52B32]">
              <MapPin size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8A8177]">
                Delivery city
              </p>
              <p className="mt-1 text-sm font-bold text-[#171717]">
                {order.city}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#F4F0E8] text-[#A52B32]">
              <CreditCard size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8A8177]">
                Payment method
              </p>
              <p className="mt-1 text-sm font-bold text-[#171717]">
                {order.payment_method}
              </p>
              <p className="mt-0.5 text-xs text-[#6A655E]">
                Pay when your order arrives
              </p>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="text-xs font-black uppercase tracking-[0.18em] text-[#171717]">
              Order summary
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8A8177]">
              {items.length} {items.length === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="divide-y divide-[#E9E5DC]">
            {items.map((item, idx) => (
              <div
                key={`${item.sku}-${idx}`}
                className="flex flex-col justify-between gap-3 py-4 first:pt-0 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#171717]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-[#6A655E]">
                    {item.color} · Size {item.size} · SKU {item.sku} · Qty {item.quantity}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-bold text-[#171717]">
                  PKR {(item.unit_price_pkr * item.quantity).toLocaleString("en-PK")}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-[#DDD7CC] pt-5">
          <div className="ml-auto max-w-sm space-y-3">
            <div className="flex justify-between text-sm text-[#6A655E]">
              <span>Subtotal</span>
              <span>PKR {order.subtotal_pkr.toLocaleString("en-PK")}</span>
            </div>
            <div className="flex justify-between text-sm text-[#6A655E]">
              <span>Shipping</span>
              <span className={order.shipping_pkr === 0 ? "font-bold text-[#58734C]" : ""}>
                {order.shipping_pkr === 0
                  ? "FREE"
                  : `PKR ${order.shipping_pkr.toLocaleString("en-PK")}`}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#DDD7CC] pt-4">
              <span className="text-xs font-black uppercase tracking-wider text-[#171717]">
                Collect on delivery
              </span>
              <span className="text-xl font-black tracking-tight text-[#171717]">
                PKR {order.total_pkr.toLocaleString("en-PK")}
              </span>
            </div>
          </div>
        </div>

        <div className="border border-[#E9E5DC] bg-[#F4F0E8] p-4 sm:p-5">
          <p className="text-sm font-bold text-[#171717]">
            What happens next?
          </p>
          <p className="mt-1 text-xs leading-6 text-[#6A655E]">
            Keep your order number handy to check the latest delivery status. Pay the displayed amount when your parcel arrives.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/track-order?order=${encodeURIComponent(order.order_number)}`}
            className="group flex min-h-13 flex-1 items-center justify-center gap-2 bg-[#171717] px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#A52B32] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A52B32]"
          >
            Track order status
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/dashboard"
            className="flex min-h-13 flex-1 items-center justify-center border border-[#BDB4A7] px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-[#171717] transition-colors hover:border-[#171717] hover:bg-[#F4F0E8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A52B32]"
          >
            View dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}