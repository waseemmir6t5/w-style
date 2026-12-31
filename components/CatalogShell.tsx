
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/types/store";

const PAGE_SIZE = 9;

type SortOption = "featured" | "newest" | "price_asc" | "price_desc";

type CatalogResponse = {
  ok: boolean;
  products: Product[];
};

type CategoriesResponse = {
  ok: boolean;
  categories: Array<{ slug: string; name: string }>;
};

function formatPrice(value: number) {
  return `PKR ${value.toLocaleString("en-PK")}`;
}

export function CatalogShell({ initialCategory = "all" }: { initialCategory?: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<[string, string][]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState<SortOption>("featured");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const hasLoadedProducts = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await fetch("/api/categories", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Categories could not be loaded.");
        }

        const data: CategoriesResponse = await response.json();

        if (!data.ok || !Array.isArray(data.categories)) {
          throw new Error("Invalid categories response.");
        }

        setCategories(data.categories.map((category) => [category.slug, category.name]));
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          console.error("Category loading failed:", err.message);
        }
      }
    }

    loadCategories();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadCategories();
    }, 15000);

    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let requestInFlight = false;

    async function loadProducts() {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        if (!hasLoadedProducts.current) setLoading(true);
        setError("");

        const params = new URLSearchParams();

        if (search.trim()) {
          params.set("q", search.trim());
        }

        if (category !== "all") {
          params.set("collection", category);
        }

        params.set("sort", sort);

        const response = await fetch(
          `/api/products?${params.toString()}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("Products could not be loaded.");
        }

        const data: CatalogResponse = await response.json();

        if (!data.ok || !Array.isArray(data.products)) {
          throw new Error("Invalid products response.");
        }

        setProducts(data.products);
        hasLoadedProducts.current = true;
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message);
          if (!hasLoadedProducts.current) setProducts([]);
        }
      } finally {
        requestInFlight = false;
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    const timer = setTimeout(loadProducts, 180);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadProducts();
    }, 15000);

    return () => {
      clearTimeout(timer);
      window.clearInterval(interval);
      controller.abort();
    };
  }, [search, category, sort, retryKey]);

  const priceBounds = useMemo(() => {
    if (products.length === 0) {
      return { min: 0, max: 100000 };
    }

    const prices = products.map((product) => Number(product.price_pkr));
    return {
      min: Math.floor(Math.min(...prices)),
      max: Math.ceil(Math.max(...prices)),
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const price = Number(product.price_pkr);
      const minimum = minPrice.trim() === "" ? null : Number(minPrice);
      const maximum = maxPrice.trim() === "" ? null : Number(maxPrice);

      if (minimum !== null && Number.isFinite(minimum) && price < minimum) {
        return false;
      }

      if (maximum !== null && Number.isFinite(maximum) && price > maximum) {
        return false;
      }

      return true;
    });
  }, [products, minPrice, maxPrice]);

  const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);
  const safePage = Math.min(page, Math.max(totalPages, 1));

  const visibleProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const hasPriceFilter = minPrice.trim() !== "" || maxPrice.trim() !== "";
  const hasFilters = search.trim() !== "" || category !== "all" || hasPriceFilter;

  function changeCategory(value: string) {
    setCategory(value);
    setPage(1);
  }

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function changeSort(value: string) {
    setSort(value as SortOption);
    setPage(1);
  }

  function changeMinPrice(value: string) {
    setMinPrice(value);
    setPage(1);
  }

  function changeMaxPrice(value: string) {
    setMaxPrice(value);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setMinPrice("");
    setMaxPrice("");
    setSort("featured");
    setPage(1);
  }

  function retryProducts() {
    setRetryKey((current) => current + 1);
  }

  function removePriceFilter() {
    setMinPrice("");
    setMaxPrice("");
    setPage(1);
  }

  const filterContentNode = (() => {
    return (
      <div className="space-y-7">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink)]">
            Filters
          </h3>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="border-t border-[var(--line)] pt-5">
          <h4 className="mb-4 text-[11px] font-bold uppercase tracking-[0.13em] text-[var(--ink)]">
            Category
          </h4>

          <div className="space-y-3">
            <label className="flex cursor-pointer items-center gap-3 text-sm text-[var(--ink)]">
              <input
                type="radio"
                name="catalog-category"
                checked={category === "all"}
                onChange={() => changeCategory("all")}
                className="accent-[var(--ink)]"
              />
              All Products
            </label>

            {categories.map(([slug, name]) => (
              <label
                key={slug}
                className="flex cursor-pointer items-center gap-3 text-sm text-[var(--ink)]"
              >
                <input
                  type="radio"
                  name="catalog-category"
                  checked={category === slug}
                  onChange={() => changeCategory(slug)}
                  className="accent-[var(--ink)]"
                />
                {name}
              </label>
            ))}
          </div>
        </div>

        <div className="border-t border-[var(--line)] pt-5">
          <h4 className="mb-2 text-[11px] font-bold uppercase tracking-[0.13em] text-[var(--ink)]">
            Price Range
          </h4>

          <p className="mb-4 text-xs leading-5 text-[var(--muted)]">
            Choose your preferred budget in PKR.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <label className="min-w-0">
              <span className="mb-2 block text-[10px] uppercase tracking-wider text-[var(--muted)]">
                Minimum
              </span>
              <input
                type="number"
                min="0"
                placeholder={String(priceBounds.min)}
                value={minPrice}
                onChange={(event) => changeMinPrice(event.target.value)}
                className="w-full min-w-0 border border-[var(--line)] bg-[var(--surface)] px-3 py-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              />
            </label>

            <label className="min-w-0">
              <span className="mb-2 block text-[10px] uppercase tracking-wider text-[var(--muted)]">
                Maximum
              </span>
              <input
                type="number"
                min="0"
                placeholder={String(priceBounds.max)}
                value={maxPrice}
                onChange={(event) => changeMaxPrice(event.target.value)}
                className="w-full min-w-0 border border-[var(--line)] bg-[var(--surface)] px-3 py-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              />
            </label>
          </div>

          <p className="mt-3 text-[10px] text-[var(--muted)]">
            Available price range: {formatPrice(priceBounds.min)} –{" "}
            {formatPrice(priceBounds.max)}
          </p>
        </div>
      </div>
    );
  })();

  return (
    <section
      className="container-store min-w-0 space-y-8 py-8 sm:py-12"
      aria-busy={loading}
    >
      <header className="min-w-0 space-y-4 border-b border-[var(--line)] pb-8 sm:pb-10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">
          W-Style / The Collection
        </p>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-bold tracking-[-0.045em] text-[var(--ink)] sm:text-4xl lg:text-5xl">
              Shop All Menswear
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)]">
              Modern essentials. Confident style. Discover menswear
              designed for everyday wear.
            </p>
          </div>

          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
            Prices in PKR / COD across Pakistan
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <label htmlFor="catalog-search" className="sr-only">
          Search products
        </label>
        <input
          id="catalog-search"
          type="search"
          value={search}
          onChange={(event) => changeSearch(event.target.value)}
          placeholder="Search products..."
          className="w-full border border-[var(--line)] bg-[var(--surface)] px-4 py-3.5 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--muted)] focus:border-[var(--ink)]"
        />

        <label htmlFor="catalog-sort" className="sr-only">
          Sort products
        </label>
        <select
          id="catalog-sort"
          value={sort}
          onChange={(event) => changeSort(event.target.value)}
          className="w-full appearance-none border border-[var(--line)] bg-[var(--surface)] px-4 py-3.5 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)]"
        >
          <option value="featured">Featured</option>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <nav
        aria-label="Product categories"
        className="flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain border-b border-[var(--line)] pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          onClick={() => changeCategory("all")}
          aria-pressed={category === "all"}
          className={`shrink-0 border px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
            category === "all"
              ? "border-[var(--ink)] bg-[var(--ink)] text-white"
              : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
          }`}
        >
          All Products
        </button>

        {categories.map(([slug, name]) => (
          <button
            key={slug}
            type="button"
            onClick={() => changeCategory(slug)}
            aria-pressed={category === slug}
            className={`shrink-0 border px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
              category === slug
                ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
          }`}
          >
            {name}
          </button>
        ))}
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4 sm:gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-2 border border-[var(--line)] px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)] transition-colors hover:border-[var(--ink)] lg:hidden"
          >
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M3 5h14M5.5 10h9M8 15h4" strokeLinecap="round" />
            </svg>
            Filters
            {hasFilters && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--ink)] text-[9px] text-white">
                !
              </span>
            )}
          </button>

          <p className="text-xs text-[var(--muted)]" aria-live="polite">
            {filteredProducts.length} products
          </p>
        </div>

        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
          {filteredProducts.length > 0
            ? `Page ${safePage} of ${Math.max(totalPages, 1)}`
            : "No results"}
        </p>
      </div>

      {hasFilters && (
        <div className="flex flex-wrap items-center gap-2">
          {search.trim() && (
            <button
              type="button"
              onClick={() => changeSearch("")}
              className="border border-[var(--line)] px-3 py-2 text-[10px] text-[var(--ink)]"
            >
              Search: {search} ×
            </button>
          )}

          {category !== "all" && (
            <button
              type="button"
              onClick={() => changeCategory("all")}
              className="border border-[var(--line)] px-3 py-2 text-[10px] text-[var(--ink)]"
            >
              {categories.find(([slug]) => slug === category)?.[1] ?? category} ×
            </button>
          )}

          {hasPriceFilter && (
            <button
              type="button"
              onClick={removePriceFilter}
              className="border border-[var(--line)] px-3 py-2 text-[10px] text-[var(--ink)]"
            >
              Price: {minPrice || "Any"} – {maxPrice || "Any"} PKR ×
            </button>
          )}

          <button
            type="button"
            onClick={clearFilters}
            className="px-2 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]"
          >
            Clear all
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="animate-pulse">
              <div className="aspect-[4/5] bg-[var(--surface-soft)]" />
              <div className="mt-4 h-3 w-3/4 bg-[var(--surface-soft)]" />
              <div className="mt-3 h-3 w-1/3 bg-[var(--surface-soft)]" />
            </div>
          ))}
          <span className="sr-only">Loading products...</span>
        </div>
      ) : error ? (
        <div className="space-y-4 py-16 text-center">
          <h2 className="text-lg font-semibold text-[var(--ink)]">
            Unable to load products
          </h2>
          <p className="text-sm text-[var(--muted)]">{error}</p>
          <button
            type="button"
            onClick={retryProducts}
            className="btn-secondary"
          >
            Try Again
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
          <aside className="hidden lg:block">
            <div className="sticky top-28">
              {filterContentNode}
            </div>
          </aside>

          <div className="min-w-0">
            {filteredProducts.length === 0 ? (
              <div className="space-y-4 py-16 text-center">
                <h2 className="text-xl font-semibold text-[var(--ink)]">
                  No products found
                </h2>
                <p className="text-sm text-[var(--muted)]">
                  Try changing your search or adjusting your filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn-secondary"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <p className="text-xs text-[var(--muted)]">
                    Showing {visibleProducts.length} of {filteredProducts.length} products
                  </p>
                  <span className="hidden text-[10px] font-medium uppercase tracking-[0.13em] text-[var(--muted)] sm:block">
                    W-Style Collection
                  </span>
                </div>

                <div className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 xl:grid-cols-3">
                  {visibleProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav
                    aria-label="Product pagination"
                    className="mt-10 flex items-center justify-center gap-5 border-t border-[var(--line)] pt-7"
                  >
                    <button
                      type="button"
                      disabled={safePage === 1}
                      onClick={() => setPage((current) => current - 1)}
                      className="border border-[var(--line)] px-4 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <span className="text-xs font-medium tabular-nums text-[var(--ink)]">
                      {safePage} / {totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={safePage === totalPages}
                      onClick={() => setPage((current) => current + 1)}
                      className="border border-[var(--line)] px-4 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setMobileFiltersOpen(false)}
            className="absolute inset-0 bg-black/50"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-filter-title"
            className="absolute right-0 top-0 flex h-full max-h-[100dvh] w-[min(88%,420px)] flex-col bg-[var(--surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-5">
              <h2
                id="mobile-filter-title"
                className="text-sm font-bold uppercase tracking-[0.15em] text-[var(--ink)]"
              >
                Filters
              </h2>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filter panel"
                className="flex h-9 w-9 items-center justify-center border border-[var(--line)] text-lg text-[var(--ink)]"
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
              {filterContentNode}
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-[var(--line)] p-5">
              <button
                type="button"
                onClick={clearFilters}
                className="border border-[var(--line)] px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[var(--ink)]"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="bg-[var(--ink)] px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-white"
              >
                Show {filteredProducts.length} products
              </button>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}

