
"use client";

import { useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/types/store";

const PAGE_SIZE = 9;

type SortOption = "featured" | "newest" | "price_asc" | "price_desc";

type CatalogResponse = {
  ok: boolean;
  products: Product[];
};

export function CatalogShell() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<[string, string][]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<SortOption>("featured");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  // Load category options from the complete product catalog.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await fetch("/api/products", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Categories could not be loaded.");
        }

        const data: CatalogResponse = await response.json();

        if (!data.ok || !Array.isArray(data.products)) {
          throw new Error("Invalid categories response.");
        }

        const unique = new Map<string, string>();

        data.products.forEach((product) => {
          if (product.category_slug && product.category_name) {
            unique.set(product.category_slug, product.category_name);
          }
        });

        setCategories(Array.from(unique.entries()));
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          console.error("Category loading failed:", err.message);
        }
      }
    }

    loadCategories();

    return () => controller.abort();
  }, []);

  // Fetch products using the selected filters.
  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        setLoading(true);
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
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message);
          setProducts([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    const timer = setTimeout(loadProducts, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category, sort, retryKey]);

  const totalPages = Math.ceil(products.length / PAGE_SIZE);
  const safePage = Math.min(page, Math.max(totalPages, 1));

  const visibleProducts = products.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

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

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setSort("featured");
    setPage(1);
  }

  function retryProducts() {
    setRetryKey((current) => current + 1);
  }

  return (
    <section
      className="container-store space-y-8 py-8 sm:py-12"
      aria-busy={loading}
    >
      {/* Editorial Catalog Heading */}
      <header className="space-y-4 border-b border-[var(--line)] pb-8 sm:pb-10">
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

      {/* Search and Sorting */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px]">
        <div className="relative">
          <label
            htmlFor="catalog-search"
            className="sr-only"
          >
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
        </div>

        <div>
          <label
            htmlFor="catalog-sort"
            className="sr-only"
          >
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
      </div>

      {/* Category Navigation */}
      <nav
        aria-label="Product categories"
        className="flex gap-2 overflow-x-auto border-b border-[var(--line)] pb-4"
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

      {/* Product Results */}
      {loading ? (
        <div
          className="grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
          role="status"
          aria-live="polite"
        >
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

          <p className="text-sm text-[var(--muted)]">
            {error}
          </p>

          <button
            type="button"
            onClick={retryProducts}
            className="btn-secondary"
          >
            Try Again
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="space-y-4 py-16 text-center">
          <h2 className="text-xl font-semibold text-[var(--ink)]">
            No products found
          </h2>

          <p className="text-sm text-[var(--muted)]">
            Try another search or explore a different category.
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
          {/* Results Information */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              className="text-xs text-[var(--muted)]"
              aria-live="polite"
            >
              Showing {visibleProducts.length} of {products.length} products
            </p>

            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
              Page {safePage} of {Math.max(totalPages, 1)}
            </p>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Product pagination"
              className="flex items-center justify-center gap-5 border-t border-[var(--line)] pt-7"
            >
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((current) => current - 1)}
                className="border border-[var(--line)] px-4 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span
                className="text-xs font-medium tabular-nums text-[var(--ink)]"
                aria-current="page"
              >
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
    </section>
  );
}
