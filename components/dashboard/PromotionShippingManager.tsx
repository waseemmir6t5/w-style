
"use client";

import { useCallback, useEffect, useState } from "react";

type Tab = "promotions" | "coupons" | "shipping" | "storefront";
type DiscountType = "percentage" | "fixed";
type TargetType = "sitewide" | "category" | "product";

interface Promotion {
  id: number;
  name: string;
  description: string | null;
  discount_type: DiscountType;
  discount_value: number;
  target_type: TargetType;
  category_id: number | null;
  product_id: number | null;
  category_name?: string | null;
  product_title?: string | null;
  max_discount_pkr: number | null;
  starts_at: string;
  ends_at: string | null;
  priority: number;
  is_stackable: boolean;
  is_active: boolean;
}

interface Coupon {
  id: number;
  code: string;
  description: string | null;
  discount_type: DiscountType;
  discount_value: number;
  min_order_pkr: number;
  max_discount_pkr: number | null;
  starts_at: string;
  expires_at: string | null;
  usage_limit: number | null;
  usage_count: number;
  per_customer_limit: number;
  is_stackable: boolean;
  is_active: boolean;
  redemption_count: number;
}

interface ShippingSettings {
  free_shipping_enabled: boolean;
  free_shipping_threshold_pkr: number;
  flat_shipping_fee_pkr: number;
}

interface StorefrontSettings {
  announcement_enabled: boolean;
  announcement_message: string;
  announcement_starts_at: string | null;
  announcement_ends_at: string | null;
  homepage_campaign_enabled: boolean;
  homepage_campaign_title: string | null;
  homepage_campaign_message: string | null;
  homepage_campaign_cta_label: string | null;
  homepage_campaign_cta_url: string | null;
  homepage_campaign_starts_at: string | null;
  homepage_campaign_ends_at: string | null;
}

interface Category {
  id: number;
  name: string;
}

interface Product {
  id: number;
  title: string;
}

const EMPTY_SHIPPING: ShippingSettings = {
  free_shipping_enabled: true,
  free_shipping_threshold_pkr: 6000,
  flat_shipping_fee_pkr: 250,
};

const EMPTY_STOREFRONT: StorefrontSettings = {
  announcement_enabled: true,
  announcement_message: "Free Cash on Delivery shipping across Pakistan on orders PKR 6,000+",
  announcement_starts_at: null,
  announcement_ends_at: null,
  homepage_campaign_enabled: false,
  homepage_campaign_title: "",
  homepage_campaign_message: "",
  homepage_campaign_cta_label: "",
  homepage_campaign_cta_url: "",
  homepage_campaign_starts_at: null,
  homepage_campaign_ends_at: null,
};

const TABS: { id: Tab; label: string; description: string }[] = [
  { id: "promotions", label: "Sales & Discounts", description: "Campaign pricing" },
  { id: "coupons", label: "Coupon Codes", description: "Customer offers" },
  { id: "shipping", label: "Shipping", description: "Delivery rules" },
  { id: "storefront", label: "Storefront", description: "Announcements" },
];

const inputClass =
  "w-full border border-[#deded8] bg-[var(--surface-elevated)] px-3 py-2.5 text-sm text-[#17191b] outline-none transition focus:border-[#17191b]";

const labelClass = "block space-y-1.5 text-xs font-semibold text-[#45494d]";

const buttonPrimary =
  "bg-[#141414] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#33383c] disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "border border-[#d9d9d2] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold transition hover:border-[#141414] disabled:opacity-50";

function formatPKR(value: number) {
  return `PKR ${Number(value || 0).toLocaleString("en-PK")}`;
}

function dateForInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

function toISOStringOrNull(value: string) {
  return value ? new Date(value).toISOString() : null;
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#777d81]">
        {eyebrow}
      </p>
      <h3 className="text-xl font-bold tracking-tight text-[#151719]">{title}</h3>
      <p className="text-xs leading-5 text-[#747a7e]">{description}</p>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className={labelClass}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 border border-[#e6e6e0] bg-[var(--surface-elevated)] p-4">
      <span className="space-y-1">
        <span className="block text-sm font-semibold text-[#17191b]">{label}</span>
        {description && (
          <span className="block text-xs leading-5 text-[#777d81]">{description}</span>
        )}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 accent-[#141414]"
      />
    </label>
  );
}

export function PromotionShippingManager() {
  const [activeTab, setActiveTab] = useState<Tab>("promotions");
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [shipping, setShipping] = useState(EMPTY_SHIPPING);
  const [storefront, setStorefront] = useState(EMPTY_STOREFRONT);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [promotionId, setPromotionId] = useState<number | null>(null);
  const [couponId, setCouponId] = useState<number | null>(null);

  const [promotionForm, setPromotionForm] = useState({
    name: "",
    description: "",
    discount_type: "percentage" as DiscountType,
    discount_value: 10,
    target_type: "sitewide" as TargetType,
    category_id: "",
    product_id: "",
    max_discount_pkr: "",
    starts_at: "",
    ends_at: "",
    priority: 0,
    is_stackable: false,
    is_active: false,
  });

  const [couponForm, setCouponForm] = useState({
    code: "",
    description: "",
    discount_type: "percentage" as DiscountType,
    discount_value: 10,
    min_order_pkr: 0,
    max_discount_pkr: "",
    starts_at: "",
    expires_at: "",
    usage_limit: "",
    per_customer_limit: 1,
    is_stackable: false,
    is_active: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const endpoints = [
        "/api/admin/promotions",
        "/api/admin/coupons",
        "/api/admin/shipping",
        "/api/admin/storefront-promo",
        "/api/admin/categories",
        "/api/products",
      ];

      const responses = await Promise.all(
        endpoints.map((endpoint) =>
          fetch(endpoint, { cache: "no-store" })
        )
      );

      const results = await Promise.all(
        responses.map(async (response) => {
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.ok) {
            throw new Error(data.error || "Could not load management data.");
          }
          return data;
        })
      );

      setPromotions(results[0].promotions || []);
      setCoupons(results[1].coupons || []);
      setShipping(results[2].settings || EMPTY_SHIPPING);
      setStorefront(results[3].settings || EMPTY_STOREFRONT);
      setCategories(results[4].categories || []);
      setProducts(results[5].products || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load promotion management data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const id = window.setTimeout(() => { void loadData(); }, 0); return () => window.clearTimeout(id); }, [loadData]);

  async function request(
    url: string,
    method: "POST" | "PATCH" | "DELETE",
    body: unknown
  ) {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Request failed.");
    }

    return data;
  }

  async function performSave(task: () => Promise<void>) {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      await task();
      setMessage("Changes saved successfully.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  function resetPromotion() {
    setPromotionId(null);
    setPromotionForm({
      name: "",
      description: "",
      discount_type: "percentage",
      discount_value: 10,
      target_type: "sitewide",
      category_id: "",
      product_id: "",
      max_discount_pkr: "",
      starts_at: "",
      ends_at: "",
      priority: 0,
      is_stackable: false,
      is_active: false,
    });
  }

  function editPromotion(item: Promotion) {
    setPromotionId(item.id);
    setPromotionForm({
      name: item.name,
      description: item.description || "",
      discount_type: item.discount_type,
      discount_value: item.discount_value,
      target_type: item.target_type,
      category_id: item.category_id ? String(item.category_id) : "",
      product_id: item.product_id ? String(item.product_id) : "",
      max_discount_pkr: item.max_discount_pkr ? String(item.max_discount_pkr) : "",
      starts_at: dateForInput(item.starts_at),
      ends_at: dateForInput(item.ends_at),
      priority: item.priority,
      is_stackable: item.is_stackable,
      is_active: item.is_active,
    });
    setActiveTab("promotions");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function savePromotion(event: React.FormEvent) {
    event.preventDefault();

    const payload = {
      ...promotionForm,
      category_id:
        promotionForm.target_type === "category"
          ? Number(promotionForm.category_id)
          : null,
      product_id:
        promotionForm.target_type === "product"
          ? Number(promotionForm.product_id)
          : null,
      max_discount_pkr: promotionForm.max_discount_pkr
        ? Number(promotionForm.max_discount_pkr)
        : null,
      starts_at: toISOStringOrNull(promotionForm.starts_at) || new Date().toISOString(),
      ends_at: toISOStringOrNull(promotionForm.ends_at),
    };

    await performSave(async () => {
      await request(
        "/api/admin/promotions",
        promotionId ? "PATCH" : "POST",
        promotionId ? { ...payload, id: promotionId } : payload
      );
      resetPromotion();
    });
  }

  async function togglePromotion(item: Promotion) {
    await performSave(async () => {
      await request("/api/admin/promotions", "PATCH", {
        id: item.id,
        is_active: !item.is_active,
      });
    });
  }

  async function deletePromotion(id: number) {
    if (!window.confirm("Delete this promotion permanently?")) return;

    await performSave(async () => {
      await request("/api/admin/promotions", "DELETE", { id });
    });
  }

  function resetCoupon() {
    setCouponId(null);
    setCouponForm({
      code: "",
      description: "",
      discount_type: "percentage",
      discount_value: 10,
      min_order_pkr: 0,
      max_discount_pkr: "",
      starts_at: "",
      expires_at: "",
      usage_limit: "",
      per_customer_limit: 1,
      is_stackable: false,
      is_active: false,
    });
  }

  function editCoupon(item: Coupon) {
    setCouponId(item.id);
    setCouponForm({
      code: item.code,
      description: item.description || "",
      discount_type: item.discount_type,
      discount_value: item.discount_value,
      min_order_pkr: item.min_order_pkr,
      max_discount_pkr: item.max_discount_pkr ? String(item.max_discount_pkr) : "",
      starts_at: dateForInput(item.starts_at),
      expires_at: dateForInput(item.expires_at),
      usage_limit: item.usage_limit === null ? "" : String(item.usage_limit),
      per_customer_limit: item.per_customer_limit,
      is_stackable: item.is_stackable,
      is_active: item.is_active,
    });
    setActiveTab("coupons");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveCoupon(event: React.FormEvent) {
    event.preventDefault();

    const payload = {
      ...couponForm,
      code: couponForm.code.trim().toUpperCase(),
      max_discount_pkr: couponForm.max_discount_pkr
        ? Number(couponForm.max_discount_pkr)
        : null,
      usage_limit: couponForm.usage_limit
        ? Number(couponForm.usage_limit)
        : null,
      starts_at: toISOStringOrNull(couponForm.starts_at) || new Date().toISOString(),
      expires_at: toISOStringOrNull(couponForm.expires_at),
    };

    await performSave(async () => {
      await request(
        "/api/admin/coupons",
        couponId ? "PATCH" : "POST",
        couponId ? { ...payload, id: couponId } : payload
      );
      resetCoupon();
    });
  }

  async function toggleCoupon(item: Coupon) {
    await performSave(async () => {
      await request("/api/admin/coupons", "PATCH", {
        id: item.id,
        is_active: !item.is_active,
      });
    });
  }

  async function deleteCoupon(id: number) {
    if (!window.confirm("Delete this coupon? Coupons with redemption history cannot be deleted.")) return;

    await performSave(async () => {
      await request("/api/admin/coupons", "DELETE", { id });
    });
  }

  async function saveShipping(event: React.FormEvent) {
    event.preventDefault();

    await performSave(async () => {
      await request("/api/admin/shipping", "PATCH", shipping);
    });
  }

  async function saveStorefront(event: React.FormEvent) {
    event.preventDefault();

    await performSave(async () => {
      await request("/api/admin/storefront-promo", "PATCH", storefront);
    });
  }

  const activePromotions = promotions.filter((item) => item.is_active).length;
  const activeCoupons = coupons.filter((item) => item.is_active).length;

  return (
    <div className="space-y-7">
      <div className="relative overflow-hidden bg-[#141414] p-6 text-white sm:p-8">
        <div className="relative z-10 max-w-2xl space-y-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-white/60">
            W-STYLE / COMMERCE CONTROL
          </p>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Promotions & Shipping
          </h2>
          <p className="max-w-xl text-xs leading-6 text-white/65 sm:text-sm">
            Control your sales, customer offers, delivery rules and storefront
            campaigns from one place.
          </p>
        </div>
        <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-14 h-52 w-52 rounded-full border border-white/10" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total promotions", value: promotions.length },
          { label: "Active promotions", value: activePromotions },
          { label: "Coupon codes", value: coupons.length },
          { label: "Active coupons", value: activeCoupons },
        ].map((stat) => (
          <div key={stat.label} className="border border-[#e5e5e0] bg-[var(--surface-elevated)] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#777d81]">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      {message && (
        <div role="status" className="border border-[#b8d5c0] bg-[#f2f8f3] p-3 text-xs text-[#245c34]">
          {message}
        </div>
      )}

      {error && (
        <div role="alert" className="border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {error}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto border-b border-[#e5e5e0] pb-0">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-w-fit border-b-2 px-4 py-3 text-left transition ${
              activeTab === tab.id
                ? "border-[#141414] text-[#141414]"
                : "border-transparent text-[#858a8e] hover:text-[#222]"
            }`}
          >
            <span className="block text-xs font-bold">{tab.label}</span>
            <span className="mt-1 block text-[10px]">{tab.description}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="border border-[#e5e5e0] bg-[var(--surface-elevated)] p-12 text-center">
          <p className="text-sm font-semibold">Loading commerce settings...</p>
          <p className="mt-1 text-xs text-[#777d81]">Connecting to W-Style database</p>
        </div>
      ) : (
        <>
          {activeTab === "promotions" && (
            <div className="space-y-7">
              <SectionHeading
                eyebrow="Campaign management"
                title={promotionId ? "Edit promotion" : "Create a promotion"}
                description="Set percentage or fixed discounts for your entire store, a category or an individual product."
              />

              <form onSubmit={savePromotion} className="space-y-5 border border-[#e5e5e0] bg-[#fafaf8] p-5 sm:p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Promotion name">
                    <input required maxLength={140} className={inputClass} value={promotionForm.name} onChange={(e) => setPromotionForm((p) => ({ ...p, name: e.target.value }))} placeholder="Winter Collection Sale" />
                  </Field>
                  <Field label="Discount target">
                    <select className={inputClass} value={promotionForm.target_type} onChange={(e) => setPromotionForm((p) => ({ ...p, target_type: e.target.value as TargetType, category_id: "", product_id: "" }))}>
                      <option value="sitewide">Entire store</option>
                      <option value="category">Specific category</option>
                      <option value="product">Specific product</option>
                    </select>
                  </Field>

                  {promotionForm.target_type === "category" && (
                    <Field label="Select category">
                      <select required className={inputClass} value={promotionForm.category_id} onChange={(e) => setPromotionForm((p) => ({ ...p, category_id: e.target.value }))}>
                        <option value="">Choose category</option>
                        {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                      </select>
                    </Field>
                  )}

                  {promotionForm.target_type === "product" && (
                    <Field label="Select product">
                      <select required className={inputClass} value={promotionForm.product_id} onChange={(e) => setPromotionForm((p) => ({ ...p, product_id: e.target.value }))}>
                        <option value="">Choose product</option>
                        {products.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                      </select>
                    </Field>
                  )}

                  <Field label="Discount type">
                    <select className={inputClass} value={promotionForm.discount_type} onChange={(e) => setPromotionForm((p) => ({ ...p, discount_type: e.target.value as DiscountType }))}>
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed amount (PKR)</option>
                    </select>
                  </Field>

                  <Field label={promotionForm.discount_type === "percentage" ? "Discount percentage" : "Discount amount (PKR)"}>
                    <input required type="number" min={1} max={promotionForm.discount_type === "percentage" ? 100 : 1000000} className={inputClass} value={promotionForm.discount_value} onChange={(e) => setPromotionForm((p) => ({ ...p, discount_value: Number(e.target.value) }))} />
                  </Field>

                  <Field label="Maximum discount cap (PKR, optional)">
                    <input type="number" min={1} className={inputClass} value={promotionForm.max_discount_pkr} onChange={(e) => setPromotionForm((p) => ({ ...p, max_discount_pkr: e.target.value }))} placeholder="No maximum" />
                  </Field>

                  <Field label="Priority">
                    <input type="number" min={0} className={inputClass} value={promotionForm.priority} onChange={(e) => setPromotionForm((p) => ({ ...p, priority: Number(e.target.value) }))} />
                  </Field>

                  <Field label="Start date and time">
                    <input type="datetime-local" className={inputClass} value={promotionForm.starts_at} onChange={(e) => setPromotionForm((p) => ({ ...p, starts_at: e.target.value }))} />
                  </Field>

                  <Field label="End date and time (optional)">
                    <input type="datetime-local" className={inputClass} value={promotionForm.ends_at} onChange={(e) => setPromotionForm((p) => ({ ...p, ends_at: e.target.value }))} />
                  </Field>

                  <div className="sm:col-span-2">
                    <Field label="Description">
                      <textarea rows={2} maxLength={1000} className={inputClass} value={promotionForm.description} onChange={(e) => setPromotionForm((p) => ({ ...p, description: e.target.value }))} placeholder="Describe this offer..." />
                    </Field>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Toggle checked={promotionForm.is_active} onChange={(v) => setPromotionForm((p) => ({ ...p, is_active: v }))} label="Activate promotion" description="An active promotion is eligible during its scheduled dates." />
                  <Toggle checked={promotionForm.is_stackable} onChange={(v) => setPromotionForm((p) => ({ ...p, is_stackable: v }))} label="Allow discount stacking" description="Allow this promotion to combine with another eligible discount." />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button disabled={saving} type="submit" className={buttonPrimary}>{promotionId ? "Save changes" : "Create promotion"}</button>
                  {promotionId && <button type="button" onClick={resetPromotion} className={buttonSecondary}>Cancel editing</button>}
                </div>
              </form>

              <div className="space-y-3">
                <h4 className="text-sm font-bold">Existing promotions ({promotions.length})</h4>
                {promotions.length === 0 ? (
                  <p className="border border-dashed border-[#d8d8d2] p-8 text-center text-xs text-[#777d81]">No promotions created yet.</p>
                ) : promotions.map((item) => (
                  <div key={item.id} className="flex flex-col justify-between gap-4 border border-[#e5e5e0] bg-[var(--surface-elevated)] p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold">{item.name}</p>
                        <span className={`px-2 py-1 text-[9px] font-bold uppercase ${item.is_active ? "bg-[#e8f3e9] text-[#28653a]" : "bg-[#f0f0ed] text-[#747a7e]"}`}>{item.is_active ? "Active" : "Paused"}</span>
                      </div>
                      <p className="text-xs text-[#777d81]">
                        {item.discount_type === "percentage" ? `${item.discount_value}% off` : `${formatPKR(item.discount_value)} off`}
                        {" Â· "}{item.target_type}
                        {item.category_name ? ` Â· ${item.category_name}` : ""}
                        {item.product_title ? ` Â· ${item.product_title}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => editPromotion(item)} className={buttonSecondary}>Edit</button>
                      <button type="button" disabled={saving} onClick={() => void togglePromotion(item)} className={buttonSecondary}>{item.is_active ? "Pause" : "Activate"}</button>
                      <button type="button" disabled={saving} onClick={() => void deletePromotion(item.id)} className="border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "coupons" && (
            <div className="space-y-7">
              <SectionHeading
                eyebrow="Customer incentives"
                title={couponId ? "Edit coupon" : "Create a coupon code"}
                description="Create customer offers with order minimums, expiry dates and redemption controls."
              />

              <form onSubmit={saveCoupon} className="space-y-5 border border-[#e5e5e0] bg-[#fafaf8] p-5 sm:p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Coupon code">
                    <input required minLength={3} maxLength={60} className={inputClass} value={couponForm.code} onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="WSTYLE20" />
                  </Field>
                  <Field label="Discount type">
                    <select className={inputClass} value={couponForm.discount_type} onChange={(e) => setCouponForm((p) => ({ ...p, discount_type: e.target.value as DiscountType }))}>
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed PKR</option>
                    </select>
                  </Field>
                  <Field label={couponForm.discount_type === "percentage" ? "Discount percentage" : "Discount amount (PKR)"}>
                    <input type="number" required min={1} max={couponForm.discount_type === "percentage" ? 100 : 1000000} className={inputClass} value={couponForm.discount_value} onChange={(e) => setCouponForm((p) => ({ ...p, discount_value: Number(e.target.value) }))} />
                  </Field>
                  <Field label="Minimum order (PKR)">
                    <input type="number" min={0} className={inputClass} value={couponForm.min_order_pkr} onChange={(e) => setCouponForm((p) => ({ ...p, min_order_pkr: Number(e.target.value) }))} />
                  </Field>
                  <Field label="Maximum discount cap (PKR, optional)">
                    <input type="number" min={1} className={inputClass} value={couponForm.max_discount_pkr} onChange={(e) => setCouponForm((p) => ({ ...p, max_discount_pkr: e.target.value }))} placeholder="No maximum" />
                  </Field>
                  <Field label="Total usage limit (optional)">
                    <input type="number" min={1} className={inputClass} value={couponForm.usage_limit} onChange={(e) => setCouponForm((p) => ({ ...p, usage_limit: e.target.value }))} placeholder="Unlimited" />
                  </Field>
                  <Field label="Per-customer usage limit">
                    <input type="number" min={1} className={inputClass} value={couponForm.per_customer_limit} onChange={(e) => setCouponForm((p) => ({ ...p, per_customer_limit: Number(e.target.value) }))} />
                  </Field>
                  <Field label="Start date and time">
                    <input type="datetime-local" className={inputClass} value={couponForm.starts_at} onChange={(e) => setCouponForm((p) => ({ ...p, starts_at: e.target.value }))} />
                  </Field>
                  <Field label="Expiry date and time (optional)">
                    <input type="datetime-local" className={inputClass} value={couponForm.expires_at} onChange={(e) => setCouponForm((p) => ({ ...p, expires_at: e.target.value }))} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Description">
                      <input maxLength={220} className={inputClass} value={couponForm.description} onChange={(e) => setCouponForm((p) => ({ ...p, description: e.target.value }))} placeholder="Offer description" />
                    </Field>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Toggle checked={couponForm.is_active} onChange={(v) => setCouponForm((p) => ({ ...p, is_active: v }))} label="Activate coupon" description="Allow customers to use this code when its dates and limits are valid." />
                  <Toggle checked={couponForm.is_stackable} onChange={(v) => setCouponForm((p) => ({ ...p, is_stackable: v }))} label="Allow stacking" description="Allow this coupon to combine with eligible promotions." />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button disabled={saving} type="submit" className={buttonPrimary}>{couponId ? "Save coupon" : "Create coupon"}</button>
                  {couponId && <button type="button" onClick={resetCoupon} className={buttonSecondary}>Cancel editing</button>}
                </div>
              </form>

              <div className="space-y-3">
                <h4 className="text-sm font-bold">Coupon codes ({coupons.length})</h4>
                {coupons.length === 0 ? (
                  <p className="border border-dashed border-[#d8d8d2] p-8 text-center text-xs text-[#777d81]">No coupon codes created yet.</p>
                ) : coupons.map((item) => (
                  <div key={item.id} className="flex flex-col justify-between gap-4 border border-[#e5e5e0] bg-[var(--surface-elevated)] p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-sm font-bold tracking-wider">{item.code}</p>
                        <span className={`px-2 py-1 text-[9px] font-bold uppercase ${item.is_active ? "bg-[#e8f3e9] text-[#28653a]" : "bg-[#f0f0ed] text-[#747a7e]"}`}>{item.is_active ? "Active" : "Disabled"}</span>
                      </div>
                      <p className="text-xs text-[#777d81]">
                        {item.discount_type === "percentage" ? `${item.discount_value}% off` : `${formatPKR(item.discount_value)} off`}
                        {" Â· "}Used {item.usage_count}{item.usage_limit === null ? " times" : ` / ${item.usage_limit}`}
                        {" Â· "}Minimum {formatPKR(item.min_order_pkr)}
                        {" Â· "}{item.redemption_count} redemptions
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => editCoupon(item)} className={buttonSecondary}>Edit</button>
                      <button type="button" disabled={saving} onClick={() => void toggleCoupon(item)} className={buttonSecondary}>{item.is_active ? "Disable" : "Activate"}</button>
                      <button type="button" disabled={saving} onClick={() => void deleteCoupon(item.id)} className="border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "shipping" && (
            <div className="max-w-3xl space-y-7">
              <SectionHeading
                eyebrow="Delivery configuration"
                title="Shipping rules"
                description="Manage free delivery eligibility and the standard Cash on Delivery fee."
              />

              <form onSubmit={saveShipping} className="space-y-5">
                <Toggle
                  checked={shipping.free_shipping_enabled}
                  onChange={(value) => setShipping((p) => ({ ...p, free_shipping_enabled: value }))}
                  label="Enable free shipping"
                  description="Eligible orders receive free delivery when they reach the configured threshold."
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Free shipping threshold (PKR)">
                    <input type="number" min={0} required className={inputClass} value={shipping.free_shipping_threshold_pkr} onChange={(e) => setShipping((p) => ({ ...p, free_shipping_threshold_pkr: Number(e.target.value) }))} />
                  </Field>
                  <Field label="Flat shipping fee (PKR)">
                    <input type="number" min={0} required className={inputClass} value={shipping.flat_shipping_fee_pkr} onChange={(e) => setShipping((p) => ({ ...p, flat_shipping_fee_pkr: Number(e.target.value) }))} />
                  </Field>
                </div>

                <div className="border border-[#e5e5e0] bg-[#f7f7f5] p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#777d81]">Current delivery preview</p>
                  <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#777d81]">Standard delivery</p>
                      <p className="mt-1 text-2xl font-bold">{formatPKR(shipping.flat_shipping_fee_pkr)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-[#777d81]">Free delivery above</p>
                      <p className="mt-1 text-2xl font-bold">{shipping.free_shipping_enabled ? formatPKR(shipping.free_shipping_threshold_pkr) : "Disabled"}</p>
                    </div>
                  </div>
                </div>

                <button disabled={saving} type="submit" className={buttonPrimary}>Save shipping settings</button>
              </form>
            </div>
          )}

          {activeTab === "storefront" && (
            <div className="max-w-3xl space-y-7">
              <SectionHeading
                eyebrow="Customer-facing content"
                title="Announcement & homepage campaign"
                description="Control promotional messages displayed across your storefront."
              />

              <form onSubmit={saveStorefront} className="space-y-5">
                <div className="space-y-3">
                  <h4 className="text-sm font-bold">Announcement bar</h4>
                  <Toggle
                    checked={storefront.announcement_enabled}
                    onChange={(value) => setStorefront((p) => ({ ...p, announcement_enabled: value }))}
                    label="Show announcement bar"
                    description="Display a promotional message at the top of your storefront."
                  />
                  <Field label="Announcement message">
                    <textarea required rows={2} maxLength={300} className={inputClass} value={storefront.announcement_message} onChange={(e) => setStorefront((p) => ({ ...p, announcement_message: e.target.value }))} />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Start date and time">
                      <input type="datetime-local" className={inputClass} value={dateForInput(storefront.announcement_starts_at)} onChange={(e) => setStorefront((p) => ({ ...p, announcement_starts_at: toISOStringOrNull(e.target.value) }))} />
                    </Field>
                    <Field label="End date and time">
                      <input type="datetime-local" className={inputClass} value={dateForInput(storefront.announcement_ends_at)} onChange={(e) => setStorefront((p) => ({ ...p, announcement_ends_at: toISOStringOrNull(e.target.value) }))} />
                    </Field>
                  </div>
                </div>

                <div className="border-t border-[#e5e5e0] pt-5">
                  <h4 className="mb-3 text-sm font-bold">Homepage campaign</h4>
                  <Toggle
                    checked={storefront.homepage_campaign_enabled}
                    onChange={(value) => setStorefront((p) => ({ ...p, homepage_campaign_enabled: value }))}
                    label="Enable homepage campaign"
                    description="Enable a dedicated promotional campaign section on the homepage."
                  />
                  <div className="mt-4 grid gap-4">
                    <Field label="Campaign title">
                      <input maxLength={180} className={inputClass} value={storefront.homepage_campaign_title || ""} onChange={(e) => setStorefront((p) => ({ ...p, homepage_campaign_title: e.target.value }))} placeholder="The Winter Edit" />
                    </Field>
                    <Field label="Campaign message">
                      <textarea rows={4} maxLength={10000} className={inputClass} value={storefront.homepage_campaign_message || ""} onChange={(e) => setStorefront((p) => ({ ...p, homepage_campaign_message: e.target.value }))} placeholder="Write your campaign message..." />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="CTA button label">
                        <input maxLength={60} className={inputClass} value={storefront.homepage_campaign_cta_label || ""} onChange={(e) => setStorefront((p) => ({ ...p, homepage_campaign_cta_label: e.target.value }))} placeholder="Shop the collection" />
                      </Field>
                      <Field label="CTA destination URL">
                        <input maxLength={300} className={inputClass} value={storefront.homepage_campaign_cta_url || ""} onChange={(e) => setStorefront((p) => ({ ...p, homepage_campaign_cta_url: e.target.value }))} placeholder="/collections/shalwar-kameez" />
                      </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Campaign start date and time">
                        <input type="datetime-local" className={inputClass} value={dateForInput(storefront.homepage_campaign_starts_at)} onChange={(e) => setStorefront((p) => ({ ...p, homepage_campaign_starts_at: toISOStringOrNull(e.target.value) }))} />
                      </Field>
                      <Field label="Campaign end date and time">
                        <input type="datetime-local" className={inputClass} value={dateForInput(storefront.homepage_campaign_ends_at)} onChange={(e) => setStorefront((p) => ({ ...p, homepage_campaign_ends_at: toISOStringOrNull(e.target.value) }))} />
                      </Field>
                    </div>
                  </div>
                </div>

                <button disabled={saving} type="submit" className={buttonPrimary}>Save storefront settings</button>
              </form>
            </div>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e5e0] pt-5">
        <p className="text-[10px] text-[#858a8e]">W-Style Commerce Management Â· Database-backed settings</p>
        <button type="button" disabled={loading || saving} onClick={() => void loadData()} className={buttonSecondary}>
          Refresh settings
        </button>
      </div>
    </div>
  );
}


