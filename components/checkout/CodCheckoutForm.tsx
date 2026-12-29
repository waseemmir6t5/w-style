"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { OrderReceiptCard, type ReceiptItem, type ReceiptOrder } from "./OrderReceiptCard";

const PAKISTAN_CITIES = [
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Karachi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Sialkot",
  "Gujranwala",
  "Muzaffarabad",
];

export function CodCheckoutForm() {
  const { items, subtotalPkr, shippingPkr, totalPkr, clearCart } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Lahore");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ order: ReceiptOrder; items: ReceiptItem[] } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.ok || !data.user) return;
        setCustomerName((prev) => prev || data.user.name || "");
        setEmail((prev) => prev || data.user.email || "");
        setPhone((prev) => prev || data.user.phone || "");
      })
      .catch(() => {});
  }, []);

  if (receipt) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <OrderReceiptCard order={receipt.order} items={receipt.items} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4 border border-[#e5e5e0] bg-[#f7f7f5] p-8">
        <h2 className="text-xl font-bold">Your bag is empty</h2>
        <p className="text-sm text-[#5b6168]">
          Add a shalwar kameez, shirt, or trouser variant before placing a Cash on Delivery order.
        </p>
        <Link href="/collections/shalwar-kameez" className="btn-primary">
          Browse Menswear
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          city: city.trim(),
          address: address.trim(),
          notes: notes.trim(),
          items: items.map((i) => ({
            variant_id: i.variant_id,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Could not place your COD order. Please check your details.");
        return;
      }

      const normalizedItems: ReceiptItem[] = (data.items || []).map(
        (it: {
          title?: string;
          title_snapshot?: string;
          sku?: string;
          sku_snapshot?: string;
          size?: string;
          size_snapshot?: string;
          color?: string;
          color_snapshot?: string;
          quantity: number;
          unit_price_pkr: number;
        }) => ({
          title: it.title ?? it.title_snapshot ?? "Item",
          sku: it.sku ?? it.sku_snapshot ?? "",
          size: it.size ?? it.size_snapshot ?? "",
          color: it.color ?? it.color_snapshot ?? "",
          quantity: it.quantity,
          unit_price_pkr: it.unit_price_pkr,
        })
      );

      setReceipt({ order: data.order, items: normalizedItems });
      clearCart();
    } catch {
      setError("Network error while submitting order. Your bag is preserved.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-5 border border-[#e5e5e0] p-6">
        <div className="border-b border-[#e5e5e0] pb-3">
          <h2 className="text-lg font-bold">Delivery Details (Cash on Delivery)</h2>
          <p className="text-xs text-[#5b6168] mt-0.5">
            Rider confirmation call may be placed before dispatch.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 text-xs bg-red-50 border border-red-200 text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1 text-xs font-medium">
            <span>Full Name *</span>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Muhammad Waseem"
              className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium">
            <span>Mobile Number *</span>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03001234567"
              className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1 text-xs font-medium">
            <span>Email (for receipt sync)</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium">
            <span>City *</span>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm bg-white outline-none focus:border-[#111315]"
            >
              {PAKISTAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium">
          <span>Street Address, Sector / Phase & Landmark *</span>
          <textarea
            required
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House/Street, area, landmark for courier delivery"
            className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium">
          <span>Delivery Notes (optional)</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Call before arrival, gate code, etc."
            className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
          />
        </label>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {submitting ? "Verifying Stock & Placing COD Order..." : `Place COD Order — PKR ${totalPkr.toLocaleString()}`}
        </button>
      </form>

      <aside className="lg:col-span-5 border border-[#e5e5e0] bg-[#f7f7f5] p-6 space-y-4 h-fit">
        <h2 className="text-sm font-bold uppercase tracking-wide">Order Summary</h2>
        <div className="space-y-3 border-b border-[#e5e5e0] pb-4">
          {items.map((item) => (
            <div key={item.variant_id} className="flex justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-xs text-[#5b6168]">
                  {item.color} · {item.size} · × {item.quantity}
                </p>
              </div>
              <span className="font-medium whitespace-nowrap">
                PKR {(item.price_pkr * item.quantity).toLocaleString()}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-xs text-[#5b6168]">
            <span>Subtotal</span>
            <span>PKR {subtotalPkr.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-xs text-[#5b6168]">
            <span>COD Delivery</span>
            <span>{shippingPkr === 0 ? "FREE" : `PKR ${shippingPkr.toLocaleString()}`}</span>
          </div>
          <div className="flex justify-between font-bold text-base pt-2 border-t border-[#e5e5e0]">
            <span>Total Payable</span>
            <span>PKR {totalPkr.toLocaleString()}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}