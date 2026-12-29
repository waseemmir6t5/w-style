import Link from "next/link";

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
    <div className="border border-[#e5e5e0] bg-[#f7f7f5] p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#e5e5e0] pb-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#5b6168]">COD Order Confirmed</p>
          <h2 className="text-2xl font-bold mt-1">{order.order_number}</h2>
        </div>
        <span className="inline-flex items-center px-3 py-1 text-xs font-semibold uppercase bg-white border border-[#e5e5e0]">
          {order.status}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <p className="text-[#5b6168]">Recipient</p>
          <p className="font-semibold text-sm text-[#111315] mt-0.5">{order.customer_name}</p>
        </div>
        <div>
          <p className="text-[#5b6168]">Destination City</p>
          <p className="font-semibold text-sm text-[#111315] mt-0.5">{order.city}</p>
        </div>
        <div>
          <p className="text-[#5b6168]">Payment Method</p>
          <p className="font-semibold text-sm text-[#111315] mt-0.5">
            {order.payment_method} (Pay on delivery)
          </p>
        </div>
      </div>

      <div className="border-t border-[#e5e5e0] pt-4 space-y-2.5 text-sm">
        {items.map((item, idx) => (
          <div key={`${item.sku}-${idx}`} className="flex justify-between gap-4">
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-xs text-[#5b6168]">
                {item.color} · Size {item.size} · {item.sku} × {item.quantity}
              </p>
            </div>
            <p className="font-medium whitespace-nowrap">
              PKR {(item.unit_price_pkr * item.quantity).toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div className="border-t border-[#e5e5e0] pt-4 space-y-1.5 text-sm">
        <div className="flex justify-between text-xs text-[#5b6168]">
          <span>Subtotal</span>
          <span>PKR {order.subtotal_pkr.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-xs text-[#5b6168]">
          <span>COD Shipping</span>
          <span>{order.shipping_pkr === 0 ? "FREE" : `PKR ${order.shipping_pkr.toLocaleString()}`}</span>
        </div>
        <div className="flex justify-between font-bold text-base pt-2 border-t border-[#e5e5e0]">
          <span>Collectable on Delivery</span>
          <span>PKR {order.total_pkr.toLocaleString()}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href={`/track-order?order=${encodeURIComponent(order.order_number)}`} className="btn-primary">
          Track Order Status
        </Link>
        <Link href="/dashboard" className="btn-secondary">
          View in Dashboard
        </Link>
      </div>
    </div>
  );
}