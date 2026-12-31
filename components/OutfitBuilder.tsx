"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Heart, Plus, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { useSavedItems, type SavedOutfitItem } from "@/components/SavedItemsProvider";
import type { Product, ProductVariant } from "@/types/store";

type SearchResponse = {
  ok?: boolean;
  products?: Product[];
  error?: string;
};

type DetailResponse = {
  ok?: boolean;
  product?: Product & { variants?: ProductVariant[] };
  error?: string;
};

interface BuilderItem {
  product: Product;
  variants: ProductVariant[];
  selectedVariantId: number;
}

function formatPkr(value: number) {
  return `PKR ${value.toLocaleString("en-PK")}`;
}

export function OutfitBuilder() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [items, setItems] = useState<BuilderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [addingSlug, setAddingSlug] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [outfitName, setOutfitName] = useState("My W-Style edit");
  const { addItem, openCart } = useCart();
  const { saveOutfit, ready: savedItemsReady } = useSavedItems();

  useEffect(() => {
    const search = query.trim();
    if (!search) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/products?q=${encodeURIComponent(search)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = (await response.json()) as SearchResponse;
        if (!response.ok || data.ok !== true || !Array.isArray(data.products)) {
          throw new Error(data.error || "Products could not be searched.");
        }
        setResults(data.products);
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") {
          setResults([]);
          setError(caught.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const totalPkr = useMemo(
    () => items.reduce((total, item) => total + item.product.price_pkr, 0),
    [items]
  );
  const visibleResults = results.slice(0, 18);

  async function addProduct(product: Product) {
    if (items.some((item) => item.product.id === product.id)) {
      setNotice(`${product.title} is already in this outfit.`);
      return;
    }
    if (items.length >= 4) {
      setNotice("An outfit can contain up to four pieces.");
      return;
    }

    setAddingSlug(product.slug);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/products/${encodeURIComponent(product.slug)}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as DetailResponse;
      if (!response.ok || data.ok !== true || !data.product) {
        throw new Error(data.error || "Product details could not be loaded.");
      }

      const variants = Array.isArray(data.product.variants) ? data.product.variants : [];
      const available = variants.find((variant) => variant.stock_qty > 0);
      if (!available) {
        setNotice(`${product.title} has no available sizes right now.`);
        return;
      }

      setItems((current) => [
        ...current,
        { product: data.product!, variants, selectedVariantId: available.id },
      ]);
      setNotice(`${product.title} added to your outfit.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Product details could not be loaded.");
    } finally {
      setAddingSlug(null);
    }
  }

  function removeItem(productId: number) {
    setItems((current) => current.filter((item) => item.product.id !== productId));
  }

  function saveCurrentOutfit() {
    if (items.length === 0) {
      setNotice("Add at least one piece before saving this outfit.");
      return;
    }
    const savedItems: SavedOutfitItem[] = items.map(({ product, variants, selectedVariantId }) => {
      const variant = variants.find((item) => item.id === selectedVariantId);
      return {
        slug: product.slug,
        title: product.title,
        image_url: product.image_url,
        price_pkr: product.price_pkr,
        size: variant?.size ?? "Not selected",
      };
    });
    saveOutfit(outfitName, savedItems);
    setNotice("Outfit saved in this browser.");
  }

  function addOutfitToBag() {
    const unavailable = items.filter((item) => {
      const variant = item.variants.find((candidate) => candidate.id === item.selectedVariantId);
      return !variant || variant.stock_qty <= 0;
    });
    if (items.length === 0 || unavailable.length > 0) {
      setNotice(
        items.length === 0
          ? "Add at least one piece before adding this outfit to your bag."
          : "Choose an in-stock size for every piece."
      );
      return;
    }

    items.forEach(({ product, variants, selectedVariantId }) => {
      const variant = variants.find((candidate) => candidate.id === selectedVariantId);
      if (!variant) return;
      addItem(
        {
          variant_id: variant.id,
          product_id: product.id,
          slug: product.slug,
          title: product.title,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          price_pkr: product.price_pkr,
          image_url: product.image_url,
          max_stock: variant.stock_qty,
        },
        1
      );
    });
    openCart();
  }

  return (
    <main className="container-store min-w-0 py-8 pb-16 sm:py-12">
      <header className="mb-8 border-b border-[var(--line)] pb-7 sm:mb-10 sm:pb-9">
        <p className="store-eyebrow">W-STYLE / PERSONAL STYLING</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="store-heading">Build your outfit.</h1>
            <p className="store-description mt-3">
              Choose real, currently listed W-Style pieces, check available sizes, and save a local outfit.
            </p>
          </div>
          <Link href="/runway" className="store-editorial-link">
            Get runway inspiration <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <section aria-labelledby="builder-search-heading" className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="store-eyebrow">Search live catalog</p>
              <h2 id="builder-search-heading" className="mt-2 text-xl font-semibold">
                Find a piece to style
              </h2>
            </div>
            <span className="text-xs text-[var(--muted)]">{items.length} / 4 pieces</span>
          </div>
          <label htmlFor="outfit-search" className="sr-only">Search products</label>
          <input
            id="outfit-search"
            type="search"
            value={query}
            onChange={(event) => {
              const nextQuery = event.target.value;
              setQuery(nextQuery);
              setResults([]);
              setError("");
              setLoading(false);
            }}
            placeholder="Search shirts, trousers, jackets..."
            className="min-h-12 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-4 text-sm outline-none transition-colors focus:border-[var(--ink)]"
          />

          {loading && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Loading products">
              {[0, 1, 2].map((item) => (
                <div key={item} className="aspect-[3/4] animate-pulse bg-[var(--surface-soft)]" />
              ))}
            </div>
          )}
          {error && (
            <div role="alert" className="border border-red-800/20 bg-red-50 px-4 py-3 text-sm text-red-900">
              {error}
            </div>
          )}
          {!loading && !error && !query.trim() && (
            <div className="border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
              Search the current catalog to start your outfit. Products and prices come from the existing store API.
            </div>
          )}
          {!loading && !error && query.trim() && results.length === 0 && (
            <div className="border border-[var(--line)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
              No matching products found. Try a broader search or browse the <Link className="underline underline-offset-4" href="/products">full collection</Link>.
            </div>
          )}
          {!loading && results.length > 0 && (
            <>
              {results.length > visibleResults.length && (
                <p className="text-xs text-[var(--muted)]">
                  Showing the first {visibleResults.length} matches. Refine your search to narrow the list.
                </p>
              )}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visibleResults.map((product, index) => {
                const inOutfit = items.some((item) => item.product.id === product.id);
                return (
                  <article key={product.id} className="min-w-0 border border-[var(--line)] bg-[var(--surface-elevated)]">
                    <Link href={`/products/${product.slug}`} className="block">
                      <div className="relative aspect-[3/4] bg-[var(--surface-soft)]">
                        <Image
                          src={product.image_url}
                          alt={product.title}
                          fill
                          sizes="(max-width: 640px) 50vw, 260px"
                          loading={index < 3 ? "eager" : "lazy"}
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    </Link>
                    <div className="space-y-2 p-3">
                      <p className="line-clamp-2 min-h-10 text-xs font-semibold">{product.title}</p>
                      <p className="text-xs font-bold tabular-nums">{formatPkr(product.price_pkr)}</p>
                      <button
                        type="button"
                        disabled={inOutfit || addingSlug === product.slug || items.length >= 4}
                        onClick={() => void addProduct(product)}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-[var(--ink)] px-3 text-[10px] font-bold uppercase tracking-[0.12em] transition-colors hover:bg-[var(--ink)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus size={14} aria-hidden="true" />
                        {inOutfit ? "In outfit" : addingSlug === product.slug ? "Loading" : "Add piece"}
                      </button>
                    </div>
                  </article>
                );
              })}
              </div>
            </>
          )}
        </section>

        <aside className="min-w-0 border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-6 lg:sticky lg:top-28">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="store-eyebrow">Your styling board</p>
              <h2 className="mt-2 text-xl font-semibold">Outfit preview</h2>
            </div>
            <span className="text-xs text-[var(--muted)]">{items.length} pieces</span>
          </div>
          <label htmlFor="outfit-name" className="mt-5 block text-xs font-semibold">Outfit name</label>
          <input
            id="outfit-name"
            value={outfitName}
            maxLength={80}
            onChange={(event) => setOutfitName(event.target.value)}
            className="mt-2 min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm outline-none focus:border-[var(--ink)]"
          />

          {items.length === 0 ? (
            <div className="mt-5 border border-dashed border-[var(--line-strong)] px-4 py-10 text-center">
              <p className="text-sm font-semibold">Your outfit is waiting.</p>
              <p className="mt-2 text-xs leading-5 text-[var(--muted)]">Search the catalog and add up to four pieces.</p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[var(--line)]">
              {items.map(({ product, variants, selectedVariantId }) => {
                const availableVariants = variants.filter((variant) => variant.stock_qty > 0);
                return (
                  <article key={product.id} className="flex gap-3 py-3">
                    <div className="relative h-20 w-16 shrink-0 bg-[var(--surface-soft)]">
                      <Image
                        src={product.image_url}
                        alt={product.title}
                        fill
                        sizes="64px"
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs font-semibold">{product.title}</p>
                      <p className="mt-1 text-xs tabular-nums">{formatPkr(product.price_pkr)}</p>
                      <label className="mt-2 block text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                        Size
                        <select
                          value={selectedVariantId}
                          disabled={availableVariants.length === 0}
                          onChange={(event) => {
                            const nextId = Number(event.target.value);
                            setItems((current) => current.map((item) =>
                              item.product.id === product.id
                                ? { ...item, selectedVariantId: nextId }
                                : item
                            ));
                          }}
                          className="ml-2 min-h-10 border border-[var(--line)] bg-[var(--surface-elevated)] px-2 text-xs text-[var(--ink)]"
                        >
                          {availableVariants.map((variant) => (
                            <option key={variant.id} value={variant.id}>
                              {variant.size} · {variant.color}
                            </option>
                          ))}
                          {availableVariants.length === 0 && <option value={selectedVariantId}>Sold out</option>}
                        </select>
                      </label>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${product.title} from outfit`}
                      onClick={() => removeItem(product.id)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center text-[var(--muted)] hover:text-[var(--accent)]"
                    >
                      <X size={17} aria-hidden="true" />
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] pt-4 text-sm">
            <span className="text-[var(--muted)]">Estimated pieces total</span>
            <strong className="tabular-nums">{formatPkr(totalPkr)}</strong>
          </div>
          <p className="mt-2 text-[10px] leading-5 text-[var(--muted)]">
            Preview only. Current stock and final prices are rechecked by the existing checkout flow.
          </p>
          {notice && <p role="status" className="mt-3 text-xs font-medium text-[var(--success)]">{notice}</p>}
          <div className="mt-4 grid gap-2">
            <button type="button" onClick={saveCurrentOutfit} disabled={!savedItemsReady} className="btn-secondary min-h-11 w-full disabled:opacity-50">
              <Heart size={16} aria-hidden="true" /> Save outfit
            </button>
            <button type="button" onClick={addOutfitToBag} disabled={items.length === 0} className="btn-primary min-h-12 w-full disabled:opacity-50">
              <ShoppingBag size={16} aria-hidden="true" /> Add outfit to bag
            </button>
            <button
              type="button"
              onClick={() => {
                setItems([]);
                setNotice("Outfit cleared.");
              }}
              disabled={items.length === 0}
              className="min-h-11 text-xs font-semibold uppercase tracking-wider text-[var(--muted)] underline underline-offset-4 disabled:opacity-40"
            >
              Clear outfit
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
