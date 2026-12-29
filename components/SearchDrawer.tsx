"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "./CartProvider";
import { CloseIcon, SearchIcon } from "./Icons";
import type { Product } from "@/types/store";

export function SearchDrawer() {
  const { isSearchOpen, closeSearch } = useCart();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSearchOpen) return;
    const handle = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();
        if (data?.ok) setResults(data.products || []);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(handle);
  }, [query, isSearchOpen]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex justify-end">
      <div className="w-full max-w-lg bg-white h-full flex flex-col">
        <div className="p-4 border-b border-[#e5e5e0] flex items-center gap-3">
          <SearchIcon className="w-5 h-5 text-[#5b6168]" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shalwar kameez, shirts, trousers..."
            className="flex-1 text-sm outline-none"
          />
          <button type="button" onClick={closeSearch} aria-label="Close search" className="p-1">
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <p className="text-sm text-[#5b6168]">Searching catalog...</p>
          ) : results.length === 0 ? (
            <p className="text-sm text-[#5b6168]">No matching menswear items found.</p>
          ) : (
            results.map((p) => (
              <Link
                key={p.id}
                href={`/products/${p.slug}`}
                onClick={closeSearch}
                className="flex items-center gap-3 p-2.5 border border-[#e5e5e0] hover:bg-[#f7f7f5]"
              >
                <img
                  src={p.image_url}
                  alt={p.title}
                  className="w-14 h-16 object-cover bg-[#f7f7f5]"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{p.title}</p>
                  <p className="text-xs text-[#5b6168]">PKR {p.price_pkr.toLocaleString()}</p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}