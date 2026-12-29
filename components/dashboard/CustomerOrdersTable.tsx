import Link from "next/link";
import type { OrderSummary } from "@/types/store";

export function CustomerOrdersTable({ orders }: { orders: OrderSummary[] }) {
  if (orders.length === 0) {
    return (
      <div className="border border-[#e5e5e0] bg-[#f7f7f5] p-8 text-center space-y-3">
        <p className="text-sm font-medium">No orders linked to your account yet.</p>
        <Link href="/collections/shalwar-kameez" className="btn-primary">
          Shop Menswear
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto border border-[#e5e5e0]">
      <table className="w-full text-left border-collapse text-sm">
        <thead className="bg-[#f7f7f5] border-b border-[#e5e5e0] text-xs uppercase text-[#5b6168]">
          <tr>
            <th className="py-3 px-4">Order #</th>
            <th className="py-3 px-4">City</th>
            <th className="py-3 px-4">COD Total</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-4 text-right">Receipt</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#e5e5e0]">
          {orders.map((o) => (
            <tr key={o.id} className="hover:bg-[#f7f7f5]/60">
              <td className="py-3 px-4 font-semibold">{o.order_number}</td>
              <td className="py-3 px-4 text-[#5b6168]">{o.city}</td>
              <td className="py-3 px-4 font-medium">PKR {o.total_pkr.toLocaleString()}</td>
              <td className="py-3 px-4">
                <span className="inline-block px-2.5 py-0.5 text-xs font-medium uppercase border border-[#e5e5e0] bg-white">
                  {o.status}
                </span>
              </td>
              <td className="py-3 px-4 text-right">
                <Link
                  href={`/track-order?order=${encodeURIComponent(o.order_number)}`}
                  className="text-xs font-semibold underline"
                >
                  Track
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}