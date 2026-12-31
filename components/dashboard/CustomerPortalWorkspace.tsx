"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  Heart,
  MapPin,
  PackageCheck,
  Shirt,
  Trash2,
  UserRound,
} from "lucide-react";
import { RunwayDialog } from "@/components/runway/RunwayDialog";
import { useCart } from "@/components/CartProvider";
import { useSavedItems } from "@/components/SavedItemsProvider";
import type { OrderSummary, Product, ProductVariant, SessionUser } from "@/types/store";

type AccountSection = "overview" | "orders" | "saved" | "style" | "addresses";
type OrderFilter = "all" | "processing" | "packed" | "dispatched" | "delivered" | "cancelled";

interface TrackingItem {
  title_snapshot: string;
  sku_snapshot: string;
  size_snapshot: string;
  color_snapshot: string;
  quantity: number;
  unit_price_pkr: number;
}

interface TrackingResponse {
  ok?: boolean;
  items?: TrackingItem[];
  error?: string;
}

interface ProductSearchResponse {
  ok?: boolean;
  products?: Product[];
  error?: string;
}

interface ProductDetailResponse {
  ok?: boolean;
  product?: Product & { variants?: ProductVariant[] };
  error?: string;
}

interface DemoAddress {
  id: string;
  label: string;
  city: string;
  address: string;
}

const sectionLinks: { id: AccountSection; label: string; icon: typeof UserRound }[] = [
  { id: "overview", label: "Overview", icon: UserRound },
  { id: "orders", label: "Orders & tracking", icon: PackageCheck },
  { id: "saved", label: "Saved & wardrobe", icon: Heart },
  { id: "style", label: "Style & fit", icon: Shirt },
  { id: "addresses", label: "Addresses", icon: MapPin },
];

const orderFilters: { id: OrderFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "processing", label: "Processing" },
  { id: "packed", label: "Packed" },
  { id: "dispatched", label: "Dispatched" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];

function formatPkr(value: number) {
  return `PKR ${value.toLocaleString("en-PK")}`;
}

function orderMatchesFilter(order: OrderSummary, filter: OrderFilter) {
  if (filter === "all") return true;
  if (filter === "processing") return order.status === "pending" || order.status === "confirmed";
  if (filter === "packed") return false;
  return order.status === filter;
}

function statusClass(status: string) {
  if (status === "delivered") return "border-emerald-700/30 bg-emerald-50 text-emerald-800";
  if (status === "cancelled") return "border-red-700/30 bg-red-50 text-red-800";
  if (status === "dispatched") return "border-blue-700/30 bg-blue-50 text-blue-800";
  if (status === "confirmed") return "border-amber-700/30 bg-amber-50 text-amber-800";
  return "border-[var(--line-strong)] bg-[var(--surface)] text-[var(--muted)]";
}

export function CustomerPortalWorkspace({
  user,
  orders,
}: {
  user: SessionUser;
  orders: OrderSummary[];
}) {
  const [section, setSection] = useState<AccountSection>("overview");
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [selectedOrder, setSelectedOrder] = useState<OrderSummary | null>(null);
  const [trackingItems, setTrackingItems] = useState<TrackingItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [reorderBusy, setReorderBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [addresses, setAddresses] = useState<DemoAddress[]>([]);
  const [addressLabel, setAddressLabel] = useState("Home");
  const [addressCity, setAddressCity] = useState("");
  const [addressText, setAddressText] = useState("");
  const [stylePreset, setStylePreset] = useState("Everyday minimal");
  const [topSize, setTopSize] = useState("M");
  const [bottomSize, setBottomSize] = useState("M");
  const [shoeSize, setShoeSize] = useState("42");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [orderUpdates, setOrderUpdates] = useState(true);
  const [styleUpdates, setStyleUpdates] = useState(false);
  const { addItem, openCart } = useCart();
  const {
    products: savedProducts,
    looks: savedLooks,
    outfits: savedOutfits,
    toggleProduct,
    toggleLook,
    removeOutfit,
  } = useSavedItems();

  const filteredOrders = useMemo(
    () => orders.filter((order) => orderMatchesFilter(order, filter)),
    [filter, orders]
  );
  const activeOrders = orders.filter(
    (order) => !["delivered", "cancelled"].includes(order.status)
  ).length;
  const currentSelectedOrder = selectedOrder
    ? orders.find((order) => order.id === selectedOrder.id) ?? selectedOrder
    : null;

  useEffect(() => {
    if (!selectedOrder) return;
    const controller = new AbortController();

    async function loadItems() {
      try {
        const response = await fetch(
          `/api/orders/${encodeURIComponent(selectedOrder!.order_number)}`,
          { cache: "no-store", signal: controller.signal }
        );
        const data = (await response.json()) as TrackingResponse;
        if (!response.ok || data.ok !== true || !Array.isArray(data.items)) {
          throw new Error(data.error || "Order details could not be loaded.");
        }
        setTrackingItems(data.items);
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") {
          setDetailError(caught.message);
        }
      } finally {
        if (!controller.signal.aborted) setDetailLoading(false);
      }
    }

    void loadItems();
    return () => controller.abort();
  }, [selectedOrder]);

  function openOrder(order: OrderSummary) {
    setTrackingItems([]);
    setDetailError("");
    setDetailLoading(true);
    setSelectedOrder(order);
  }

  function closeOrderDetails() {
    setSelectedOrder(null);
    setDetailLoading(false);
  }

  async function reorder(order: OrderSummary) {
    setReorderBusy(order.id);
    setNotice("");
    let added = 0;
    const skipped: string[] = [];

    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(order.order_number)}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as TrackingResponse;
      if (!response.ok || data.ok !== true || !Array.isArray(data.items)) {
        throw new Error(data.error || "This order could not be loaded for reorder.");
      }

      for (const line of data.items) {
        try {
          const searchResponse = await fetch(
            `/api/products?q=${encodeURIComponent(line.title_snapshot)}`,
            { cache: "no-store" }
          );
          const searchData = (await searchResponse.json()) as ProductSearchResponse;
          if (!searchResponse.ok || searchData.ok !== true || !Array.isArray(searchData.products)) {
            skipped.push(line.title_snapshot);
            continue;
          }
          const matchingProduct = searchData.products.find(
            (product) => product.title.toLocaleLowerCase() === line.title_snapshot.toLocaleLowerCase()
          );
          if (!matchingProduct) {
            skipped.push(line.title_snapshot);
            continue;
          }

          const detailResponse = await fetch(
            `/api/products/${encodeURIComponent(matchingProduct.slug)}`,
            { cache: "no-store" }
          );
          const detailData = (await detailResponse.json()) as ProductDetailResponse;
          if (!detailResponse.ok || detailData.ok !== true || !detailData.product) {
            skipped.push(line.title_snapshot);
            continue;
          }
          const variant = detailData.product.variants?.find(
            (candidate) => candidate.sku === line.sku_snapshot && candidate.stock_qty > 0
          );
          if (!variant) {
            skipped.push(line.title_snapshot);
            continue;
          }

          addItem(
            {
              variant_id: variant.id,
              product_id: detailData.product.id,
              slug: detailData.product.slug,
              title: detailData.product.title,
              sku: variant.sku,
              size: variant.size,
              color: variant.color,
              price_pkr: detailData.product.price_pkr,
              image_url: detailData.product.image_url,
              max_stock: variant.stock_qty,
            },
            Math.min(line.quantity, variant.stock_qty)
          );
          added += 1;
        } catch {
          skipped.push(line.title_snapshot);
        }
      }

      if (added > 0) {
        openCart();
        setNotice(
          skipped.length > 0
            ? `${added} item(s) added to your bag. ${skipped.length} item(s) were unavailable or changed.`
            : `${added} item(s) added to your bag. Checkout will recheck price and stock.`
        );
      } else {
        setNotice("No matching in-stock items could be added. Browse current products to rebuild this order.");
      }
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "Reorder could not be completed.");
    } finally {
      setReorderBusy(null);
    }
  }

  function addAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const label = addressLabel.trim().slice(0, 40);
    const city = addressCity.trim().slice(0, 80);
    const address = addressText.trim().slice(0, 500);
    if (!label || city.length < 2 || address.length < 6) {
      setNotice("Enter a label, city, and delivery address to preview this address.");
      return;
    }
    setAddresses((current) => [
      ...current,
      { id: `address-${Date.now()}`, label, city, address },
    ]);
    setAddressCity("");
    setAddressText("");
    setAddressFormOpen(false);
    setNotice("Address added for this preview session only. It was not saved or sent.");
  }

  function saveStylePreferences() {
    setNotice(`Style preferences preview updated: ${stylePreset}, ${topSize}/${bottomSize}, shoe ${shoeSize}.`);
  }

  function renderOrders(limit?: number) {
    const visibleOrders = limit ? filteredOrders.slice(0, limit) : filteredOrders;
    if (visibleOrders.length === 0) {
      return (
        <div className="border border-[var(--line)] bg-[var(--surface)] px-5 py-10 text-center">
          <p className="text-sm font-semibold">No orders in this view.</p>
          {filter === "packed" && (
            <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-[var(--muted)]">
              The current store order system has no separate “Packed” status yet; this filter is shown without inventing order state.
            </p>
          )}
          {filter === "all" && (
            <Link href="/products" className="btn-primary mt-5 min-h-11">Explore products</Link>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {visibleOrders.map((order) => (
          <article key={order.id} className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">Order</p>
                <p className="mt-1 text-sm font-bold">{order.order_number}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">{String(order.created_at).slice(0, 10)} · COD</p>
              </div>
              <span className={`border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusClass(order.status)}`}>
                {order.status}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-[var(--line)] pt-3">
              <div>
                <p className="text-xs text-[var(--muted)]">{order.city}</p>
                <p className="mt-1 text-sm font-bold tabular-nums">{formatPkr(order.total_pkr)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openOrder(order)}
                  className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold hover:border-[var(--ink)]"
                >
                  Details
                </button>
                <Link
                  href={`/track-order?order=${encodeURIComponent(order.order_number)}`}
                  className="inline-flex min-h-11 items-center border border-[var(--line)] px-3 text-xs font-semibold hover:border-[var(--ink)]"
                >
                  Track
                </Link>
                <button
                  type="button"
                  disabled={reorderBusy === order.id}
                  onClick={() => void reorder(order)}
                  className="btn-primary min-h-11 px-3 text-xs disabled:opacity-50"
                >
                  {reorderBusy === order.id ? "Checking..." : "Reorder"}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    );
  }

  return (
    <main className="container-store min-w-0 py-7 sm:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <p className="store-eyebrow">W-STYLE / CUSTOMER ACCOUNT</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Welcome, {user.name}</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">{user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/" className="btn-secondary min-h-11">Preview storefront</Link>
          {user.role === "admin" && (
            <Link href="/admin" className="btn-secondary min-h-11">Admin Console</Link>
          )}
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="btn-primary min-h-11">Sign out</button>
          </form>
        </div>
      </header>

      <nav
        aria-label="Account sections"
        className="scrollbar-hide mb-6 flex gap-2 overflow-x-auto border-b border-[var(--line)] pb-3 lg:hidden"
      >
        {sectionLinks.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={section === id ? "page" : undefined}
            onClick={() => setSection(id)}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 border px-3 text-xs font-semibold ${
              section === id
                ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                : "border-[var(--line)] bg-[var(--surface-elevated)] text-[var(--muted)]"
            }`}
          >
            <Icon size={15} aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <nav aria-label="Account sections" className="sticky top-28 space-y-1 border border-[var(--line)] bg-[var(--surface)] p-2">
            {sectionLinks.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={section === id ? "page" : undefined}
                onClick={() => setSection(id)}
                className={`flex min-h-11 w-full items-center gap-3 px-3 text-left text-xs font-semibold transition-colors ${
                  section === id
                    ? "bg-[var(--ink)] text-white"
                    : "text-[var(--muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon size={16} aria-hidden="true" />
                {label}
              </button>
            ))}
            <Link href="/runway" className="flex min-h-11 items-center gap-3 px-3 text-xs font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
              <ArrowUpRight size={16} aria-hidden="true" /> Try the Look
            </Link>
            <Link href="/outfit-builder" className="flex min-h-11 items-center gap-3 px-3 text-xs font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
              <Shirt size={16} aria-hidden="true" /> Outfit Builder
            </Link>
          </nav>
        </aside>

        <section className="min-w-0" aria-live="polite">
          {notice && (
            <div role="status" className="mb-4 border border-[var(--line)] bg-[var(--surface-elevated)] px-4 py-3 text-sm">
              {notice}
            </div>
          )}

          {section === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Active orders", activeOrders, "Current account orders"],
                  ["Saved products", savedProducts.length, "Stored in this browser"],
                  ["Saved looks & outfits", savedLooks.length + savedOutfits.length, "Your local wardrobe"],
                ].map(([label, value, note]) => (
                  <article key={String(label)} className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">{label}</p>
                    <p className="mt-3 text-3xl font-semibold tabular-nums">{value}</p>
                    <p className="mt-1 text-xs text-[var(--muted)]">{note}</p>
                  </article>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Link href="/runway" className="group border border-[var(--line)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--accent)] sm:p-6">
                  <p className="store-eyebrow">Try the Look</p>
                  <h2 className="mt-3 text-xl font-semibold">Explore six styled looks</h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Open the runway studio and save looks to your wardrobe.</p>
                  <span className="mt-4 inline-flex min-h-11 items-center gap-2 text-xs font-bold uppercase tracking-wider">Open runway <ArrowUpRight size={15} aria-hidden="true" /></span>
                </Link>
                <Link href="/outfit-builder" className="group border border-[var(--line)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--accent)] sm:p-6">
                  <p className="store-eyebrow">Personal styling</p>
                  <h2 className="mt-3 text-xl font-semibold">Build an outfit</h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Select live catalog products, sizes, and add your outfit to the existing bag.</p>
                  <span className="mt-4 inline-flex min-h-11 items-center gap-2 text-xs font-bold uppercase tracking-wider">Start building <ArrowUpRight size={15} aria-hidden="true" /></span>
                </Link>
              </div>

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-semibold">Recent orders</h2>
                  <button type="button" onClick={() => setSection("orders")} className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold underline underline-offset-4">
                    View all <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
                {renderOrders(3)}
              </section>
            </div>
          )}

          {section === "orders" && (
            <div className="space-y-5">
              <div>
                <p className="store-eyebrow">Order history</p>
                <h2 className="mt-2 text-2xl font-semibold">Orders & tracking</h2>
                <p className="mt-2 text-sm text-[var(--muted)]">COD status comes from your existing store orders.</p>
              </div>
              <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-2">
                {orderFilters.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={filter === item.id}
                    onClick={() => setFilter(item.id)}
                    className={`min-h-11 shrink-0 border px-3 text-xs font-semibold ${
                      filter === item.id
                        ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                        : "border-[var(--line)] bg-[var(--surface-elevated)] text-[var(--muted)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {renderOrders()}
            </div>
          )}

          {section === "saved" && (
            <div className="space-y-8">
              <div>
                <p className="store-eyebrow">Your wardrobe</p>
                <h2 className="mt-2 text-2xl font-semibold">Saved items & looks</h2>
                <p className="mt-2 text-sm text-[var(--muted)]">Saved products, outfits, and runway looks stay in this browser only.</p>
              </div>
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold">Products ({savedProducts.length})</h3>
                  <Link href="/products" className="text-xs font-semibold underline underline-offset-4">Browse products</Link>
                </div>
                {savedProducts.length === 0 ? (
                  <p className="border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">Use the heart button on a product card or product page to save it here.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {savedProducts.map((product) => (
                      <article key={product.slug} className="border border-[var(--line)] bg-[var(--surface-elevated)]">
                        <Link href={`/products/${product.slug}`} className="block">
                          <div className="aspect-[3/4] bg-[var(--surface-soft)]">
                            {/* Saved product photos use the same source as the store catalog. */}
                            <div className="relative aspect-[3/4]">
                              <Image src={product.image_url} alt={product.title} fill sizes="(max-width: 640px) 50vw, 260px" className="object-cover" unoptimized />
                            </div>
                          </div>
                          <div className="p-3">
                            <p className="line-clamp-2 min-h-10 text-xs font-semibold">{product.title}</p>
                            <p className="mt-2 text-xs font-bold tabular-nums">{formatPkr(product.price_pkr)}</p>
                          </div>
                        </Link>
                        <button type="button" onClick={() => toggleProduct(product)} className="flex min-h-11 w-full items-center justify-center gap-2 border-t border-[var(--line)] text-xs font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
                          <Trash2 size={14} aria-hidden="true" /> Remove
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <h3 className="text-lg font-semibold">Runway looks ({savedLooks.length})</h3>
                {savedLooks.length === 0 ? (
                  <p className="border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">Save a look from the <Link className="underline underline-offset-4" href="/runway">Try the Look runway</Link> to keep it here.</p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {savedLooks.map((look) => (
                      <article key={look.id} className="flex items-center justify-between gap-3 border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">{look.edit}</p>
                          <h4 className="mt-1 font-semibold">{look.name}</h4>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Link href="/runway" aria-label={`View ${look.name} on runway`} className="flex min-h-11 min-w-11 items-center justify-center border border-[var(--line)] hover:border-[var(--ink)]">
                            <ArrowUpRight size={16} aria-hidden="true" />
                          </Link>
                          <button type="button" aria-label={`Remove ${look.name} from saved looks`} onClick={() => toggleLook(look)} className="flex min-h-11 min-w-11 items-center justify-center border border-[var(--line)] hover:border-[var(--accent)] hover:text-[var(--accent)]">
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold">Saved outfits ({savedOutfits.length})</h3>
                  <Link href="/outfit-builder" className="text-xs font-semibold underline underline-offset-4">Open outfit builder</Link>
                </div>
                {savedOutfits.length === 0 ? (
                  <p className="border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">Build and save an outfit to create your local wardrobe shortlist.</p>
                ) : (
                  <div className="space-y-3">
                    {savedOutfits.map((outfit) => (
                      <article key={outfit.id} className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h4 className="font-semibold">{outfit.name}</h4>
                              <p className="mt-1 text-xs text-[var(--muted)]">{outfit.items.length} pieces · saved {outfit.savedAt.slice(0, 10)}</p>
                          </div>
                          <button type="button" onClick={() => removeOutfit(outfit.id)} className="inline-flex min-h-11 items-center gap-2 px-2 text-xs font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
                            <Trash2 size={14} aria-hidden="true" /> Remove
                          </button>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {outfit.items.map((item) => (
                            <Link key={`${outfit.id}-${item.slug}`} href={`/products/${item.slug}`} className="border border-[var(--line)] px-3 py-2 text-xs hover:border-[var(--ink)]">
                              {item.title} · {item.size}
                            </Link>
                          ))}
                          <span className="ml-auto text-xs font-semibold tabular-nums">
                            Preview total: {formatPkr(outfit.items.reduce((total, item) => total + item.price_pkr, 0))}
                          </span>
                        </div>
                        <Link href="/outfit-builder" className="mt-3 inline-flex min-h-11 items-center gap-2 text-xs font-semibold underline underline-offset-4">
                          Build a similar outfit <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {section === "style" && (
            <section className="max-w-3xl space-y-5">
              <div>
                <p className="store-eyebrow">Personal fit</p>
                <h2 className="mt-2 text-2xl font-semibold">Style profile</h2>
                <p className="mt-2 text-sm text-[var(--muted)]">Preferences below are a local UI preview only; they are not saved to your account.</p>
              </div>
              <div className="grid gap-4 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:grid-cols-2 sm:p-6">
                <label className="space-y-2 text-xs font-semibold">
                  Preferred style
                  <select value={stylePreset} onChange={(event) => setStylePreset(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                    {["Everyday minimal", "Smart casual", "Traditional", "Relaxed utility"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="space-y-2 text-xs font-semibold">
                  Top size
                  <select value={topSize} onChange={(event) => setTopSize(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                    {["S", "M", "L", "XL", "XXL"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="space-y-2 text-xs font-semibold">
                  Bottom size
                  <select value={bottomSize} onChange={(event) => setBottomSize(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                    {["S", "M", "L", "XL", "XXL"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="space-y-2 text-xs font-semibold">
                  Footwear size
                  <select value={shoeSize} onChange={(event) => setShoeSize(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                    {["40", "41", "42", "43", "44", "45"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="flex min-h-11 items-center gap-3 text-xs font-semibold sm:col-span-2">
                  <input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                  Prefer reduced motion in this account preview
                </label>
                <label className="flex min-h-11 items-center gap-3 text-xs font-semibold sm:col-span-2">
                  <input type="checkbox" checked={orderUpdates} onChange={(event) => setOrderUpdates(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                  Order update notifications preference preview
                </label>
                <label className="flex min-h-11 items-center gap-3 text-xs font-semibold sm:col-span-2">
                  <input type="checkbox" checked={styleUpdates} onChange={(event) => setStyleUpdates(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                  New collection and styling updates preference preview
                </label>
                <button type="button" onClick={saveStylePreferences} className="btn-primary min-h-11 sm:col-span-2">Preview preferences</button>
              </div>
            </section>
          )}

          {section === "addresses" && (
            <section className="max-w-3xl space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="store-eyebrow">Delivery preferences</p>
                  <h2 className="mt-2 text-2xl font-semibold">Addresses</h2>
                  <p className="mt-2 text-sm text-[var(--muted)]">Demo-only address entries stay in memory and clear when this page reloads.</p>
                </div>
                <button type="button" onClick={() => setAddressFormOpen((open) => !open)} className="btn-secondary min-h-11">
                  {addressFormOpen ? "Close form" : "Add address"}
                </button>
              </div>
              {addressFormOpen && (
                <form onSubmit={addAddress} className="grid gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-2 sm:p-5">
                  <label className="space-y-2 text-xs font-semibold">Label
                    <input value={addressLabel} onChange={(event) => setAddressLabel(event.target.value)} maxLength={40} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" required />
                  </label>
                  <label className="space-y-2 text-xs font-semibold">City
                    <input value={addressCity} onChange={(event) => setAddressCity(event.target.value)} maxLength={80} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" required />
                  </label>
                  <label className="space-y-2 text-xs font-semibold sm:col-span-2">Delivery address
                    <textarea value={addressText} onChange={(event) => setAddressText(event.target.value)} maxLength={500} minLength={6} rows={3} className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2.5 text-sm" required />
                  </label>
                  <button type="submit" className="btn-primary min-h-11 sm:col-span-2">Add preview address</button>
                </form>
              )}
              {addresses.length === 0 ? (
                <div className="border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-5 py-10 text-center">
                  <MapPin className="mx-auto" size={22} aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold">No preview addresses added.</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">This front-end demo does not store or send delivery details.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {addresses.map((address) => (
                    <article key={address.id} className="flex flex-wrap items-start justify-between gap-3 border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                      <div><h3 className="font-semibold">{address.label}</h3><p className="mt-1 text-xs text-[var(--muted)]">{address.city}</p><p className="mt-2 text-sm">{address.address}</p></div>
                      <button type="button" onClick={() => setAddresses((current) => current.filter((item) => item.id !== address.id))} className="min-h-11 px-3 text-xs font-semibold text-[var(--muted)] hover:text-[var(--accent)]">Remove</button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </section>
      </div>

      {currentSelectedOrder && (
        <RunwayDialog title={`Order ${currentSelectedOrder.order_number}`} onClose={closeOrderDetails} className="w-full max-w-2xl p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">COD Order details</p>
              <h2 className="mt-2 text-xl font-semibold">{currentSelectedOrder.order_number}</h2>
            </div>
            <button type="button" onClick={closeOrderDetails} className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold">Close</button>
          </div>
          <div className="mt-5 grid gap-3 border-y border-[var(--line)] py-4 sm:grid-cols-2">
            <p className="text-sm"><span className="text-[var(--muted)]">Status: </span><strong className="capitalize">{currentSelectedOrder.status}</strong></p>
            <p className="text-sm"><span className="text-[var(--muted)]">Payment: </span><strong>Cash on Delivery</strong></p>
            <p className="text-sm"><span className="text-[var(--muted)]">City: </span><strong>{currentSelectedOrder.city}</strong></p>
            <p className="text-sm"><span className="text-[var(--muted)]">Total: </span><strong className="tabular-nums">{formatPkr(currentSelectedOrder.total_pkr)}</strong></p>
            {currentSelectedOrder.address && <p className="text-sm sm:col-span-2"><span className="text-[var(--muted)]">Delivery address: </span>{currentSelectedOrder.address}</p>}
          </div>
          <h3 className="mt-5 font-semibold">Items</h3>
          {detailLoading && <p className="mt-3 text-sm text-[var(--muted)]">Loading order items…</p>}
          {detailError && <p role="alert" className="mt-3 text-sm text-red-800">{detailError}</p>}
          {!detailLoading && !detailError && (
            <div className="mt-3 divide-y divide-[var(--line)]">
              {trackingItems.map((item, index) => (
                <div key={`${item.sku_snapshot}-${index}`} className="flex flex-wrap justify-between gap-3 py-3 text-sm">
                  <div><p className="font-semibold">{item.title_snapshot}</p><p className="mt-1 text-xs text-[var(--muted)]">{item.color_snapshot} · Size {item.size_snapshot} · Qty {item.quantity}</p></div>
                  <strong className="tabular-nums">{formatPkr(item.unit_price_pkr * item.quantity)}</strong>
                </div>
              ))}
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/track-order?order=${encodeURIComponent(currentSelectedOrder.order_number)}`} className="btn-secondary min-h-11">Track order</Link>
            <button type="button" onClick={() => void reorder(currentSelectedOrder)} disabled={reorderBusy === currentSelectedOrder.id} className="btn-primary min-h-11 disabled:opacity-50">
              {reorderBusy === currentSelectedOrder.id ? "Checking current stock..." : "Reorder to bag"}
            </button>
          </div>
        </RunwayDialog>
      )}
    </main>
  );
}
