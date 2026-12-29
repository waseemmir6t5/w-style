"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "./CartProvider";
import { BagIcon, SearchIcon, UserIcon } from "./Icons";
import { CartDrawer } from "./CartDrawer";
import { SearchDrawer } from "./SearchDrawer";
import type { SessionUser } from "@/types/store";

export function SiteHeader() {
  const { itemCount, openCart, openSearch } = useCart();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && data.user) setUser(data.user);
      })
      .catch(() => {});
  }, []);

  const accountHref = user?.role === "admin" ? "/admin" : user ? "/dashboard" : "/login";

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#e5e5e0]">
        <div className="container-store h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-lg font-bold tracking-tight text-[#111315]">
              W-STYLE
            </Link>
            <nav className="hidden md:flex items-center gap-5 text-sm text-[#5b6168]">
              <Link href="/collections/shalwar-kameez" className="hover:text-[#111315]">
                Shalwar Kameez
              </Link>
              <Link href="/collections/shirts" className="hover:text-[#111315]">
                Shirts
              </Link>
              <Link href="/collections/trousers" className="hover:text-[#111315]">
                Trousers
              </Link>
              <Link href="/track-order" className="hover:text-[#111315]">
                Track Order
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search products"
              className="p-2 text-[#111315] hover:bg-[#f7f7f5] rounded"
            >
              <SearchIcon className="w-5 h-5" />
            </button>

            <Link
              href={accountHref}
              aria-label={user ? "Account dashboard" : "Sign in"}
              className="p-2 text-[#111315] hover:bg-[#f7f7f5] rounded flex items-center gap-1.5 text-xs font-medium"
            >
              <UserIcon className="w-5 h-5" />
              <span className="hidden sm:inline">
                {user ? (user.role === "admin" ? "Admin" : "Account") : "Login"}
              </span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label="Open shopping bag"
              className="relative p-2 text-[#111315] hover:bg-[#f7f7f5] rounded"
            >
              <BagIcon className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#111315] text-white text-[10px] font-semibold flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>
      <SearchDrawer />
      <CartDrawer />
    </>
  );
}