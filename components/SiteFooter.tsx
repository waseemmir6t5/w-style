"use client";

import Link from "next/link";
import { useState } from "react";

export function SiteFooter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  async function onSubscribe(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (res.ok && data?.ok) {
      setEmail("");
      setStatus("Subscribed to W-Style drops.");
    } else {
      setStatus(data?.error || "Could not subscribe.");
    }
  }

  return (
    <footer className="border-t border-[#e5e5e0] bg-[#f7f7f5] mt-16">
      <div className="container-store py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
        <div className="space-y-2">
          <p className="font-bold text-base">W-STYLE</p>
          <p className="text-[#5b6168] text-xs leading-relaxed">
            Modern Pakistani menswear built for clean drape, daily durability, and nationwide Cash on Delivery.
          </p>
        </div>

        <div className="space-y-2 text-xs">
          <p className="font-semibold uppercase tracking-wide text-[#111315]">Collections</p>
          <div className="flex flex-col gap-1.5 text-[#5b6168]">
            <Link href="/collections/shalwar-kameez">Shalwar Kameez</Link>
            <Link href="/collections/shirts">Shirts</Link>
            <Link href="/collections/trousers">Trousers</Link>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <p className="font-semibold uppercase tracking-wide text-[#111315]">Support</p>
          <div className="flex flex-col gap-1.5 text-[#5b6168]">
            <Link href="/track-order">Track Order</Link>
            <Link href="/policies">Shipping & COD Policy</Link>
            <Link href="/dashboard">Customer Dashboard</Link>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <p className="font-semibold uppercase tracking-wide text-[#111315]">Drop Alerts</p>
          <form onSubmit={onSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 bg-white border border-[#e5e5e0] px-3 py-2 text-xs outline-none"
            />
            <button type="submit" className="btn-primary py-2 px-3 text-xs">
              Join
            </button>
          </form>
          {status && <p className="text-[#111315]">{status}</p>}
        </div>
      </div>
    </footer>
  );
}