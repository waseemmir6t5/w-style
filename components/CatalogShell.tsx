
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

  // Load category options once from the complete product catalog.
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

  // Fetch filtered products from the database API.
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

    // Debounce search to reduce unnecessary API requests.
    const timer = setTimeout(loadProducts, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category, sort]);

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

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setSort("featured");
    setPage(1);
  }

  return (
    <section className="container-store py-10 space-y-7">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-[#5b6168]">
          W-Style Collection
        </p>

        <h1 className="text-3xl font-bold tracking-tight">
          Shop All Menswear
        </h1>

        <p className="text-sm text-[#5b6168]">
          Explore our latest menswear collection, priced in PKR.
        </p>
      </div>

      {/* Search and sorting */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => changeSearch(event.target.value)}
          placeholder="Search products..."
          aria-label="Search products"
          className="w-full border border-[#e5e5e0] bg-white px-4 py-3 text-sm outline-none focus:border-[#111315]"
        />

        <select
          value={sort}
          onChange={(event) => {
            setSort(event.target.value as SortOption);
            setPage(1);
          }}
          aria-label="Sort products"
          className="w-full border border-[#e5e5e0] bg-white px-4 py-3 text-sm outline-none focus:border-[#111315]"
        >
          <option value="featured">Featured</option>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => changeCategory("all")}
          aria-pressed={category === "all"}
          className={`border px-4 py-2 text-xs font-medium ${
            category === "all"
              ? "bg-[#111315] text-white border-[#111315]"
              : "border-[#e5e5e0] hover:border-[#111315]"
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
            className={`border px-4 py-2 text-xs font-medium ${
              category === slug
                ? "bg-[#111315] text-white border-[#111315]"
                : "border-[#e5e5e0] hover:border-[#111315]"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {/* Product results */}
      {loading ? (
        <div
          className="py-16 text-center text-sm text-[#5b6168]"
          role="status"
          aria-live="polite"
        >
          Loading products...
        </div>
      ) : error ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={() => {
              setPage(1);
              setSearch((value) => value);
              setSort((value) => value);
              setCategory((value) => value);
            }}
            className="btn-secondary"
          >
            Retry
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <h2 className="text-lg font-semibold">
            No products found
          </h2>

          <p className="text-sm text-[#5b6168]">
            Try another search or category.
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
          <div className="flex justify-between items-center text-xs text-[#5b6168]">
            <span>{products.length} products</span>

            <span>
              Page {safePage} of {Math.max(totalPages, 1)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Product pagination"
              className="flex justify-center items-center gap-3 pt-5"
            >
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((current) => current - 1)}
                className="btn-secondary disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm">
                {safePage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="btn-secondary disabled:opacity-40"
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

