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
    <div
      className="w-search-backdrop fixed inset-0 z-[60] flex justify-end bg-black/60 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeSearch();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Search W-Style products"
        className="w-search-panel flex h-full min-h-0 w-full max-w-2xl flex-col overflow-hidden bg-[var(--bg)] text-[var(--ink)] shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-4 sm:px-9 sm:py-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--accent)]">
              W-STYLE / DISCOVER
            </p>
            <h2 className="mt-2 text-2xl font-black uppercase tracking-tight">
              Find your style
            </h2>
          </div>
          <button type="button" onClick={closeSearch} aria-label="Close search" className="w-icon-button">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="shrink-0 px-4 pt-5 sm:px-9 sm:pt-10">
          <label htmlFor="w-style-search" className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
            What are you looking for?
          </label>
          <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] pb-4 transition-colors focus-within:border-[var(--accent)]">
            <SearchIcon className="h-6 w-6 shrink-0 text-[var(--accent)]" />
            <input
              id="w-style-search"
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search menswear..."
              className="min-w-0 flex-1 bg-transparent text-lg font-medium outline-none placeholder:text-[#A49C91] sm:text-2xl"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="text-[10px] font-bold uppercase tracking-widest text-[var(--muted)] hover:text-[var(--accent)]">
                Clear
              </button>
            )}
          </div>
          <p className="mt-4 text-[10px] uppercase tracking-widest text-[var(--muted)]">
            Search products, styles and collections
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-9 sm:py-8">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-[0.2em]">
              {query.trim() ? "Search results" : "Discover W-Style"}
            </h3>
            {loading && (
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent)]">
                Searching...
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="flex animate-pulse gap-4">
                  <div className="h-24 w-20 bg-[#E3DED4]" />
                  <div className="flex-1 space-y-3 pt-3">
                    <div className="h-3 w-2/3 bg-[#E3DED4]" />
                    <div className="h-3 w-1/3 bg-[#E3DED4]" />
                  </div>
                </div>
              ))}
            </div>
          ) : results.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {results.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  onClick={closeSearch}
                  className="group flex min-w-0 gap-3 border border-[var(--line)] bg-[var(--surface-elevated)] p-2.5 sm:gap-4 sm:p-3 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent)] hover:shadow-lg"
                >
                  <div className="h-24 w-[68px] shrink-0 sm:h-28 sm:w-20 overflow-hidden bg-[var(--surface-soft)]">
                    <img
                      src={p.image_url}
                      alt={p.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <p className="line-clamp-2 text-sm font-bold uppercase tracking-tight">{p.title}</p>
                    <p className="mt-2 text-xs font-semibold text-[var(--accent)]">
                      PKR {p.price_pkr.toLocaleString("en-PK")}
                    </p>
                    <span className="mt-3 text-[9px] font-bold uppercase tracking-widest text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]">
                      View product ↗
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : query.trim() ? (
            <p className="py-12 text-center text-sm text-[var(--muted)]">
              No matching products found. Try another search.
            </p>
          ) : (
            <p className="py-12 text-center text-sm text-[var(--muted)]">
              Start typing to discover your next favourite style.
            </p>
          )}
        </div>

        <div className="shrink-0 border-t border-[var(--line)] px-4 py-4 sm:px-9">
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
            W-STYLE / MODERN MENSWEAR
          </p>
        </div>
      </section>
    </div>
  );
}
