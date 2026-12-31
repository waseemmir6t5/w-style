"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  BadgePercent,
  Boxes,
  ChartNoAxesCombined,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  MessageSquareText,
  Package,
  Settings2,
  ShieldCheck,
  Shirt,
  Star,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AdminInventoryTable, type AdminOrderRow, type AdminVariantRow } from "@/components/dashboard/AdminInventoryTable";
import { AdminProductManager } from "@/components/dashboard/AdminProductManager";
import { AdminUsersDirectory } from "@/components/dashboard/AdminUsersDirectory";
import PreviewManage from "@/components/admin-manage/PreviewManage";
import { PromotionShippingManager } from "@/components/dashboard/PromotionShippingManager";
import { RunwayDialog } from "@/components/runway/RunwayDialog";
import { RunwayFigure } from "@/components/runway/RunwayArt";
import { RUNWAY_LOOKS } from "@/components/runway/runway-data";

type AdminSection =
  | "overview"
  | "users"
  | "reviews"
  | "catalog"
  | "offers"
  | "revenue"
  | "stock"
  | "runway"
  | "moderation"
  | "audit";

const adminSections: { id: AdminSection; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "Users", icon: Users },
  { id: "reviews", label: "Reviews & feedback", icon: MessageSquareText },
  { id: "catalog", label: "Catalog & variants", icon: Package },
  { id: "offers", label: "Offers & deals", icon: BadgePercent },
  { id: "revenue", label: "Revenue & margin", icon: ChartNoAxesCombined },
  { id: "stock", label: "Low-stock intelligence", icon: Boxes },
  { id: "runway", label: "Runway & builder CMS", icon: Shirt },
  { id: "moderation", label: "Moderation queue", icon: ClipboardCheck },
  { id: "audit", label: "UI audit & appearance", icon: Settings2 },
];

function formatPkr(value: number) {
  return `PKR ${value.toLocaleString("en-PK")}`;
}

function PanelHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="space-y-2">
      <p className="store-eyebrow">{eyebrow}</p>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p className="max-w-3xl text-sm leading-6 text-[var(--muted)]">{description}</p>
    </header>
  );
}

function AdminOverview({
  orders,
  variants,
  onNavigate,
  demoMode,
}: {
  orders: AdminOrderRow[];
  variants: AdminVariantRow[];
  onNavigate: (section: AdminSection) => void;
  demoMode: boolean;
}) {
  const [period, setPeriod] = useState<"today" | "7d" | "30d" | "90d">("7d");
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const [userCount, setUserCount] = useState<number | null>(demoMode ? 8 : null);
  const [userCountError, setUserCountError] = useState("");
  const pendingOrders = orders.filter((order) => order.status === "pending").length;
  const lowStock = variants.filter((variant) => variant.stock_qty <= 5).length;
  const trend = period === "today"
    ? [24, 42, 35, 57, 48, 69, 54]
    : period === "30d"
      ? [34, 51, 41, 63, 54, 72, 81]
      : period === "90d"
        ? [28, 39, 48, 45, 59, 70, 76]
        : [31, 44, 37, 61, 53, 74, 66];

  useEffect(() => {
    if (demoMode) return;

    const controller = new AbortController();
    async function loadUserCount() {
      try {
        const response = await fetch("/api/admin/users", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = (await response.json()) as { ok?: boolean; users?: unknown[]; error?: string };
        if (!response.ok || data.ok !== true || !Array.isArray(data.users)) {
          throw new Error(data.error || "User count is unavailable.");
        }
        setUserCount(data.users.length);
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") {
          setUserCountError(caught.message);
        }
      }
    }
    void loadUserCount();
    return () => controller.abort();
  }, [demoMode]);
  const alerts = [
    { id: "stock", label: `${lowStock} variant(s) at or below the demo low-stock threshold`, action: "stock" as const },
    { id: "orders", label: `${pendingOrders} pending order(s) in the currently loaded feed`, action: "catalog" as const },
    { id: "cms", label: "Runway and builder settings are local preview state only", action: "runway" as const },
  ].filter((alert) => !dismissedAlerts.includes(alert.id));

  const metrics = [
    { label: "Gross revenue", value: "PKR 184,500", note: "Illustrative demo value" },
    { label: "Net revenue", value: "PKR 168,240", note: "Illustrative demo value" },
    { label: "Active offers", value: "04", note: "Prototype offer set" },
    { label: "Low-stock SKUs", value: String(lowStock), note: "Based on loaded variants; threshold ≤ 5" },
    { label: "Total users", value: userCount === null ? "Loading…" : String(userCount), note: demoMode ? "Sample directory preview" : "Existing directory endpoint · up to 200 rows" },
    { label: "Pending orders", value: String(pendingOrders), note: `From ${orders.length} loaded order(s)` },
    { label: "Bundle attach rate", value: "12.4%", note: "Illustrative demo value" },
  ];

  return (
    <div className="space-y-6">
      <PanelHeading
        eyebrow="Admin / Command center"
        title="Overview"
        description={demoMode
          ? "Sample orders, users, and inventory let you explore the dashboard before backend setup. All figures and edits in this preview are local-only."
          : "Live order and inventory counts come from the existing admin page data. Revenue, margin, offers, and attach rate below are labeled illustrative UI values and are not connected to checkout."}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Preview period</p>
        <div className="flex gap-1" role="group" aria-label="Select demo report period">
          {([
            ["today", "Today"],
            ["7d", "7D"],
            ["30d", "30D"],
            ["90d", "90D"],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={period === id} onClick={() => setPeriod(id)} className={`min-h-11 border px-3 text-xs font-semibold ${period === id ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--line)] bg-[var(--surface-elevated)] text-[var(--muted)]"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <article key={metric.label} className="min-w-0 border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">{metric.label}</p>
            <p className="mt-3 truncate text-xl font-semibold tabular-nums">{metric.value}</p>
            <p className="mt-2 text-[10px] leading-4 text-[var(--muted)]">{metric.note}</p>
          </article>
        ))}
      </div>
      {userCountError && <p role="alert" className="border border-red-800/20 bg-red-50 px-4 py-3 text-xs text-red-900">{userCountError}</p>}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,.7fr)]">
        <section className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5" aria-labelledby="admin-trend-heading">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="store-eyebrow">Demo reporting</p><h3 id="admin-trend-heading" className="mt-2 text-lg font-semibold">Sales trend preview</h3></div>
            <span className="border border-[var(--line)] px-2 py-1 text-[10px] font-semibold uppercase">Illustrative</span>
          </div>
          <div className="mt-6 flex h-44 items-end gap-2 border-b border-l border-[var(--line)] px-3 pb-0">
            {trend.map((height, index) => (
              <div key={`${period}-${index}`} className="flex h-full flex-1 items-end">
                <span title={`Illustrative period point ${index + 1}`} className="w-full bg-[var(--accent)]/70 transition-[height] duration-300 motion-reduce:transition-none" style={{ height: `${height}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-[var(--muted)]"><span>Start</span><span>End of selected period</span></div>
        </section>

        <section className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5" aria-labelledby="admin-alerts-heading">
          <div className="flex items-center justify-between gap-3">
            <h3 id="admin-alerts-heading" className="text-lg font-semibold">Alerts inbox</h3>
            <span className="text-xs text-[var(--muted)]">{alerts.length} open</span>
          </div>
          <div className="mt-3 space-y-2">
            {alerts.length === 0 && <p className="py-5 text-sm text-[var(--muted)]">No open preview alerts.</p>}
            {alerts.map((alert) => (
              <article key={alert.id} className="flex items-start gap-3 border border-[var(--line)] p-3">
                <CircleAlert size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                <div className="min-w-0 flex-1"><p className="text-xs leading-5">{alert.label}</p><button type="button" onClick={() => onNavigate(alert.action)} className="mt-2 min-h-9 text-[10px] font-bold uppercase underline underline-offset-4">Review section</button></div>
                <button type="button" aria-label={`Dismiss ${alert.id} alert`} onClick={() => setDismissedAlerts((current) => [...current, alert.id])} className="flex h-9 w-9 shrink-0 items-center justify-center text-[var(--muted)] hover:text-[var(--ink)]"><X size={14} aria-hidden="true" /></button>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5">
        <h3 className="text-lg font-semibold">Quick actions</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {([
            { label: "Open user directory", section: "users", icon: Users },
            { label: "Review customer feedback", section: "reviews", icon: MessageSquareText },
            { label: "Manage catalog", section: "catalog", icon: Package },
            { label: "Review low stock", section: "stock", icon: Boxes },
            { label: "Open moderation queue", section: "moderation", icon: ClipboardCheck },
          ] as { label: string; section: AdminSection; icon: LucideIcon }[]).map(({ label, section, icon: ActionIcon }) => {
            return (
              <button key={section} type="button" onClick={() => onNavigate(section)} className="flex min-h-12 items-center justify-between gap-3 border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-left text-xs font-semibold hover:border-[var(--ink)]">
                <span className="inline-flex items-center gap-2"><ActionIcon size={16} aria-hidden="true" />{label}</span><ChevronRight size={14} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

type ReviewStatus = "Pending" | "Published" | "Hidden";
type PreviewReview = {
  id: string;
  customer: string;
  product: string;
  rating: number;
  submitted: string;
  text: string;
  status: ReviewStatus;
  reply: string;
};

function ReviewsFeedbackWorkspace() {
  const [reviews, setReviews] = useState<PreviewReview[]>([
    { id: "review-demo-01", customer: "Ayaan Demo", product: "Everyday Oxford Shirt", rating: 5, submitted: "Demo · 2 days ago", text: "Comfortable fit and the fabric feels good for daily wear.", status: "Pending", reply: "" },
    { id: "review-demo-02", customer: "Hamza Sample", product: "Relaxed Everyday Trouser", rating: 4, submitted: "Demo · 4 days ago", text: "Good stitching and an easy fit. Would like more colour options.", status: "Published", reply: "Thank you for sharing your feedback." },
    { id: "review-demo-03", customer: "Bilal Preview", product: "Classic Kurta", rating: 3, submitted: "Demo · 1 week ago", text: "Looks nice, but the size felt a little different than expected.", status: "Pending", reply: "" },
  ]);
  const [filter, setFilter] = useState<ReviewStatus | "All">("Pending");
  const [selected, setSelected] = useState<PreviewReview | null>(null);
  const [reply, setReply] = useState("");
  const [notice, setNotice] = useState("");
  const visibleReviews = reviews.filter((review) => filter === "All" || review.status === filter);

  function updateStatus(review: PreviewReview, status: ReviewStatus) {
    setReviews((current) => current.map((item) => item.id === review.id ? { ...item, status } : item));
    setNotice(`${review.customer}'s sample review marked ${status.toLowerCase()} in this preview.`);
  }

  function saveReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanReply = reply.trim();
    if (!selected || cleanReply.length < 3) return;
    setReviews((current) => current.map((item) => item.id === selected.id ? { ...item, reply: cleanReply } : item));
    setSelected((current) => current ? { ...current, reply: cleanReply } : current);
    setReply("");
    setNotice("Reply saved locally for this sample review.");
  }

  return (
    <div className="space-y-5">
      <PanelHeading
        eyebrow="Admin / Customer voice"
        title="Reviews & feedback"
        description="Review sample customer feedback, publish or hide a review, and draft a reply. This preview uses fictional records and does not connect to a review or feedback API."
      />
      {notice && <p role="status" className="border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-2">
        {(["Pending", "Published", "Hidden", "All"] as const).map((status) => (
          <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)} className={`min-h-11 shrink-0 border px-3 text-xs font-semibold ${filter === status ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--line)] bg-[var(--surface-elevated)]"}`}>
            {status} ({reviews.filter((review) => status === "All" || review.status === status).length})
          </button>
        ))}
      </div>
      {visibleReviews.length === 0 ? (
        <div className="border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">No sample reviews in this filter.</div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visibleReviews.map((review) => (
            <article key={review.id} className="space-y-4 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{review.customer}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">{review.product} · {review.submitted}</p>
                </div>
                <span className="border border-[var(--line)] px-2 py-1 text-[10px] font-bold uppercase">{review.status}</span>
              </div>
              <div className="flex items-center gap-1 text-[var(--accent-warm)]" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill={index < review.rating ? "currentColor" : "none"} aria-hidden="true" />)}
                <span className="ml-1 text-xs text-[var(--muted)]">{review.rating}/5</span>
              </div>
              <p className="text-sm leading-6">{review.text}</p>
              {review.reply && <p className="border-l-2 border-[var(--accent)] pl-3 text-xs leading-5 text-[var(--muted)]">Store reply: {review.reply}</p>}
              <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-3">
                <button type="button" onClick={() => { setSelected(review); setReply(review.reply); }} className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold hover:border-[var(--ink)]">View & reply</button>
                <button type="button" onClick={() => updateStatus(review, review.status === "Published" ? "Hidden" : "Published")} className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold hover:border-[var(--ink)]">{review.status === "Published" ? "Hide preview" : "Publish preview"}</button>
              </div>
            </article>
          ))}
        </div>
      )}
      {selected && (
        <RunwayDialog title={`Reply to ${selected.customer}`} onClose={() => setSelected(null)} className="w-full max-w-lg p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div><p className="store-eyebrow">{selected.product}</p><p className="mt-3 text-sm leading-6">{selected.text}</p></div>
            <button type="button" aria-label="Close review details" onClick={() => setSelected(null)} className="flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--line)]"><X size={16} aria-hidden="true" /></button>
          </div>
          <form onSubmit={saveReply} className="mt-5 space-y-3">
            <label htmlFor="demo-review-reply" className="block text-xs font-semibold">Store reply · preview only</label>
            <textarea id="demo-review-reply" value={reply} onChange={(event) => setReply(event.target.value)} maxLength={500} rows={4} className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-sm" placeholder="Write a helpful response..." />
            <button type="submit" className="btn-primary min-h-11 w-full">Save reply preview</button>
          </form>
        </RunwayDialog>
      )}
    </div>
  );
}

type DemoOfferKind = "Percentage" | "Fixed amount" | "BOGO" | "Free delivery" | "Full-look bundle" | "Spend tier";

interface DemoOffer {
  id: string;
  name: string;
  kind: DemoOfferKind;
  value: string;
  active: boolean;
  cap: string;
  stackable: boolean;
  starts: string;
  ends: string;
}

function DemoOfferWorkspace({ demoMode }: { demoMode: boolean }) {
  const [offers, setOffers] = useState<DemoOffer[]>([
    { id: "offer-demo-01", name: "Full Look Preview", kind: "Full-look bundle", value: "10%", active: true, cap: "Demo only", stackable: false, starts: "Preview", ends: "Preview" },
    { id: "offer-demo-02", name: "First Order Example", kind: "Percentage", value: "5%", active: false, cap: "100 uses", stackable: false, starts: "Preview", ends: "Preview" },
  ]);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<DemoOfferKind>("Percentage");
  const [value, setValue] = useState("");
  const [usageCap, setUsageCap] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [stackable, setStackable] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function createOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const safeName = name.trim().slice(0, 80);
    const parsedValue = Number(value);
    const requiresNumber = kind === "Percentage" || kind === "Fixed amount";
    const validValue = requiresNumber
      ? Number.isFinite(parsedValue) && parsedValue > 0 && (kind !== "Percentage" || parsedValue <= 100)
      : value.trim().length > 0;
    const parsedUsageCap = Number(usageCap);
    if (safeName.length < 3 || !validValue || !Number.isInteger(parsedUsageCap) || parsedUsageCap < 1) {
      setError("Enter an offer name, value, and usage cap.");
      return;
    }
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      setError("End date must be after the start date.");
      return;
    }
    setOffers((current) => [{
      id: `demo-offer-${Date.now()}`,
      name: safeName,
      kind,
      value: value.trim().slice(0, 30),
      active: false,
      cap: `${parsedUsageCap} uses`,
      stackable,
      starts: startDate || "Now (preview)",
      ends: endDate || "No end (preview)",
    }, ...current]);
    setName("");
    setValue("");
    setUsageCap("");
    setStartDate("");
    setEndDate("");
    setStackable(false);
    setError("");
    setNotice("Prototype offer added for this session only. It does not change checkout pricing.");
  }

  return (
    <div className="space-y-6">
      <PanelHeading eyebrow="Admin / Promotions" title="Offers & flash deals" description={demoMode
        ? "Create and pause sample promotions to preview the workflow. These examples do not change product prices or checkout."
        : "Create and pause local UI-only offer examples. Use the existing connected promotion manager below for current store configuration; this prototype panel does not change product prices or checkout."} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
        <form onSubmit={createOffer} className="space-y-3 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
          <div><p className="store-eyebrow">Prototype offer builder</p><h3 className="mt-2 font-semibold">Create a preview deal</h3></div>
          <label className="block space-y-1.5 text-xs font-semibold">Offer name
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" placeholder="e.g. Studio edit preview" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold">Offer type
              <select value={kind} onChange={(event) => setKind(event.target.value as DemoOfferKind)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                {["Percentage", "Fixed amount", "BOGO", "Free delivery", "Full-look bundle", "Spend tier"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="block space-y-1.5 text-xs font-semibold">Value / rule
              <input value={value} onChange={(event) => setValue(event.target.value)} maxLength={30} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" placeholder="10% or PKR 500" />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold">Starts
              <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold">Ends
              <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" />
            </label>
          </div>
          <label className="block space-y-1.5 text-xs font-semibold">Usage cap
            <input type="number" min="1" step="1" value={usageCap} onChange={(event) => setUsageCap(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" placeholder="e.g. 100" />
          </label>
          <label className="flex min-h-11 items-center gap-3 text-xs font-semibold">
            <input type="checkbox" checked={stackable} onChange={(event) => setStackable(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            Stackable preview {stackable ? "on" : "off"}
          </label>
          <p className="text-[10px] leading-5 text-[var(--muted)]">Scope, schedules, stackability, usage caps, and pause state in this preview are not applied by the store API.</p>
          {error && <p role="alert" className="text-xs text-red-900">{error}</p>}
          {notice && <p role="status" className="text-xs text-emerald-900">{notice}</p>}
          <button type="submit" className="btn-primary min-h-11 w-full">Add demo offer</button>
        </form>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Preview offers ({offers.length})</h3><span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">Session only</span></div>
          {offers.map((offer) => (
            <article key={offer.id} className="flex flex-wrap items-center justify-between gap-3 border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <div className="min-w-0"><h4 className="font-semibold">{offer.name}</h4><p className="mt-1 text-xs text-[var(--muted)]">{offer.kind} · {offer.value} · Cap {offer.cap} · {offer.stackable ? "Stackable demo" : "Exclusive demo"}</p><p className="mt-1 text-[10px] text-[var(--muted)]">{offer.starts} → {offer.ends}</p><p className={`mt-2 text-[10px] font-bold uppercase ${offer.active ? "text-emerald-800" : "text-[var(--muted)]"}`}>{offer.active ? "Preview active" : "Paused"}</p></div>
              <button type="button" aria-pressed={offer.active} onClick={() => setOffers((current) => current.map((item) => item.id === offer.id ? { ...item, active: !item.active } : item))} className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold hover:border-[var(--ink)]">{offer.active ? "Pause preview" : "Activate preview"}</button>
            </article>
          ))}
        </section>
      </div>
      {!demoMode && <details className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Existing connected promotions, coupons & shipping</summary>
        <p className="mb-4 text-xs leading-5 text-[var(--muted)]">This existing module keeps its current API integration and store settings behavior.</p>
        <PromotionShippingManager />
      </details>}
    </div>
  );
}

function RevenueWorkspace() {
  const [period, setPeriod] = useState("30D");
  const [breakdown, setBreakdown] = useState("Category");
  const reports: Record<string, [string, string][]> = {
    Today: [
      ["Gross sales", "PKR 12,400"],
      ["Offers / discounts", "PKR 620"],
      ["Returns / COD adjustments", "PKR 0"],
      ["Net revenue", "PKR 11,780"],
      ["Realized", "PKR 7,900"],
      ["Pending COD", "PKR 3,880"],
    ],
    "7D": [
      ["Gross sales", "PKR 68,700"],
      ["Offers / discounts", "PKR 3,150"],
      ["Returns / COD adjustments", "PKR 2,400"],
      ["Net revenue", "PKR 63,150"],
      ["Realized", "PKR 42,000"],
      ["Pending COD", "PKR 21,150"],
    ],
    "30D": [
      ["Gross sales", "PKR 184,500"],
      ["Offers / discounts", "PKR 8,260"],
      ["Returns / COD adjustments", "PKR 8,000"],
      ["Net revenue", "PKR 168,240"],
      ["Realized", "PKR 121,500"],
      ["Pending COD", "PKR 46,740"],
    ],
    "90D": [
      ["Gross sales", "PKR 498,200"],
      ["Offers / discounts", "PKR 21,400"],
      ["Returns / COD adjustments", "PKR 17,500"],
      ["Net revenue", "PKR 459,300"],
      ["Realized", "PKR 336,000"],
      ["Pending COD", "PKR 123,300"],
    ],
  };
  const revenueRows = reports[period] ?? reports["30D"];
  const breakdownRows = breakdown === "Category"
    ? [["Shirts", "PKR 62,400"], ["Trousers", "PKR 48,900"], ["Shalwar Kameez", "PKR 37,800"]]
    : breakdown === "Runway look"
      ? [["The Clean Commute", "PKR 24,500"], ["Quiet Form", "PKR 18,200"], ["Work in Ease", "PKR 14,700"]]
      : [["Delivered COD", "PKR 121,500"], ["Pending COD", "PKR 46,740"], ["Cancelled / adjusted", "PKR 8,000"]];

  function exportCsv() {
    const rows = [
      ["Report", "Value"],
      ["Period", period],
      ...revenueRows,
      ["Breakdown", breakdown],
      ...breakdownRows,
      ["Source", "Illustrative front-end demo data; not store accounting."],
    ];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `w-style-revenue-preview-${period.toLowerCase()}.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-6">
      <PanelHeading eyebrow="Admin / Reporting" title="Revenue & margin" description="All values in this revenue workspace are illustrative preview data. Current orders do not provide authoritative discounts, returns, cost basis, or payment realization fields for this view." />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {["Today", "7D", "30D", "90D"].map((item) => <button key={item} type="button" aria-pressed={period === item} onClick={() => setPeriod(item)} className={`min-h-11 border px-3 text-xs font-semibold ${period === item ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--line)] bg-[var(--surface-elevated)]"}`}>{item}</button>)}
        </div>
        <button type="button" onClick={exportCsv} className="btn-secondary min-h-11"><ArrowDownToLine size={15} aria-hidden="true" /> Export demo CSV</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {revenueRows.map(([label, value]) => <article key={label} className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4"><p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">{label}</p><p className="mt-3 text-xl font-semibold tabular-nums">{value}</p><p className="mt-2 text-[10px] text-[var(--muted)]">Illustrative · {period}</p></article>)}
      </div>
      <section className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="store-eyebrow">Preview breakdown</p><h3 className="mt-2 font-semibold">Revenue sample</h3></div>
          <label className="text-xs font-semibold">Breakdown
            <select value={breakdown} onChange={(event) => setBreakdown(event.target.value)} className="ml-2 min-h-11 border border-[var(--line)] bg-[var(--surface-elevated)] px-3">
              {["Category", "Runway look", "Payment / COD status"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-4 divide-y divide-[var(--line)]">
          {breakdownRows.map(([label, value]) => <div key={label} className="flex justify-between gap-3 py-3 text-sm"><span>{label}</span><strong className="tabular-nums">{value}</strong></div>)}
        </div>
        <p className="mt-3 text-[10px] text-[var(--muted)]">No real financial or margin calculation is made here.</p>
      </section>
    </div>
  );
}

function LowStockWorkspace({ variants }: { variants: AdminVariantRow[] }) {
  const [draftStock, setDraftStock] = useState<Record<number, number>>({});
  const [selectedVariant, setSelectedVariant] = useState<AdminVariantRow | null>(null);
  const [restockAmount, setRestockAmount] = useState("1");
  const [reasonCode, setReasonCode] = useState("Purchase order");
  const [autoPause, setAutoPause] = useState(true);
  const [bundleGuard, setBundleGuard] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [lowOnly, setLowOnly] = useState(true);

  const stockFor = (variant: AdminVariantRow) => draftStock[variant.variant_id] ?? variant.stock_qty;
  const visibleVariants = variants.filter((variant) => !lowOnly || stockFor(variant) <= 5);

  function previewRestock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedVariant) return;
    const amount = Number(restockAmount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 10000) {
      setError("Enter a whole-number restock amount from 1 to 10,000.");
      return;
    }
    setDraftStock((current) => ({
      ...current,
      [selectedVariant.variant_id]: stockFor(selectedVariant) + amount,
    }));
    setNotice(`Preview quantity updated for ${selectedVariant.sku}. This was not saved to store inventory.`);
    setError("");
    setSelectedVariant(null);
  }

  function stockStatus(quantity: number) {
    if (quantity === 0) return ["Out of stock", "border-red-800/30 bg-red-50 text-red-900"];
    if (quantity <= 2) return ["Critical", "border-red-800/30 bg-red-50 text-red-900"];
    if (quantity <= 5) return ["Low stock", "border-[var(--accent-warm)] bg-[var(--surface)] text-[var(--ink)]"];
    return ["Healthy", "border-emerald-800/30 bg-emerald-50 text-emerald-900"];
  }

  return (
    <div className="space-y-5">
      <PanelHeading eyebrow="Admin / Inventory health" title="Low-stock intelligence" description="Initial quantities come from the existing admin inventory query. Restock changes and automation toggles in this panel are preview-only; use the existing catalog stock manager to save real quantities." />
      {notice && <p role="status" className="border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="border border-red-800/20 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex min-h-12 items-center justify-between gap-3 border border-[var(--line)] bg-[var(--surface-elevated)] px-4 text-xs font-semibold">
          Demo: auto-pause offers at zero stock
          <input type="checkbox" checked={autoPause} onChange={(event) => setAutoPause(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
        </label>
        <label className="flex min-h-12 items-center justify-between gap-3 border border-[var(--line)] bg-[var(--surface-elevated)] px-4 text-xs font-semibold">
          Demo: disable full look if a piece is missing
          <input type="checkbox" checked={bundleGuard} onChange={(event) => setBundleGuard(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--muted)]">{variants.length} current variant row(s) · low-stock threshold is a demo value of 5.</p>
        <button type="button" aria-pressed={lowOnly} onClick={() => setLowOnly((current) => !current)} className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold">{lowOnly ? "Showing low stock only" : "Showing all variants"}</button>
      </div>
      {variants.length === 0 ? (
        <div className="border border-[var(--line)] bg-[var(--surface)] p-8 text-sm text-[var(--muted)]">No variants were returned by the existing inventory query.</div>
      ) : (
        <div className="overflow-x-auto border border-[var(--line)] bg-[var(--surface-elevated)]">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[var(--line)] bg-[var(--surface)] text-[10px] uppercase tracking-wider text-[var(--muted)]"><tr><th className="px-4 py-3">SKU</th><th className="px-4 py-3">Product / size</th><th className="px-4 py-3">Current preview qty</th><th className="px-4 py-3">Health</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">
              {visibleVariants.map((variant) => {
                const quantity = stockFor(variant);
                const [label, classes] = stockStatus(quantity);
                return (
                  <tr key={variant.variant_id}>
                    <td className="px-4 py-3 font-mono text-xs">{variant.sku}</td>
                    <td className="px-4 py-3"><p className="font-semibold">{variant.title}</p><p className="mt-1 text-xs text-[var(--muted)]">{variant.color} · {variant.size}</p></td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{quantity}</td>
                    <td className="px-4 py-3"><span className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase ${classes}`}>{label}</span></td>
                    <td className="px-4 py-3 text-right"><button type="button" onClick={() => { setSelectedVariant(variant); setError(""); setNotice(""); }} className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold hover:border-[var(--ink)]">Restock preview</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visibleVariants.length === 0 && <p className="p-6 text-sm text-[var(--muted)]">No variants meet the current demo threshold.</p>}
        </div>
      )}
      {selectedVariant && (
        <RunwayDialog title={`Restock preview for ${selectedVariant.sku}`} onClose={() => setSelectedVariant(null)} className="w-full max-w-md p-5">
          <div className="flex items-start justify-between gap-3"><div><p className="store-eyebrow">Preview only</p><h3 className="mt-2 text-lg font-semibold">{selectedVariant.title}</h3><p className="mt-1 text-xs text-[var(--muted)]">{selectedVariant.sku} · current {stockFor(selectedVariant)}</p></div><button type="button" aria-label="Close restock preview" onClick={() => setSelectedVariant(null)} className="flex h-11 w-11 items-center justify-center border border-[var(--line)]"><X size={16} aria-hidden="true" /></button></div>
          <form onSubmit={previewRestock} className="mt-5 space-y-3">
            <label className="block space-y-2 text-xs font-semibold">Quantity to preview
              <input type="number" min="1" max="10000" step="1" value={restockAmount} onChange={(event) => setRestockAmount(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" />
            </label>
            <label className="block space-y-2 text-xs font-semibold">Reason code
              <select value={reasonCode} onChange={(event) => setReasonCode(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                {["Purchase order", "Stock correction", "Customer return", "Other"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <p className="text-[10px] text-[var(--muted)]">Reason: {reasonCode}. This preview does not call an inventory API.</p>
            {error && <p role="alert" className="text-xs text-red-900">{error}</p>}
            <button type="submit" className="btn-primary min-h-11 w-full">Apply preview quantity</button>
          </form>
        </RunwayDialog>
      )}
    </div>
  );
}

function BulkCatalogPreview({ variants }: { variants: AdminVariantRow[] }) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [status, setStatus] = useState<"Active" | "Draft" | "Archived">("Active");
  const [priceDraft, setPriceDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const products = Array.from(
    variants.reduce((unique, variant) => {
      if (!unique.has(variant.product_id)) unique.set(variant.product_id, variant);
      return unique;
    }, new Map<number, AdminVariantRow>()).values()
  ).slice(0, 8);

  function toggleProduct(productId: number) {
    setSelectedIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    );
    setNotice("");
  }

  function previewBulkChange() {
    const price = priceDraft.trim() ? Number(priceDraft) : null;
    if (selectedIds.length === 0) {
      setError("Select at least one product for the preview.");
      return;
    }
    if (priceDraft.trim() && (price === null || !Number.isFinite(price) || price < 0 || price > 10000000)) {
      setError("Enter a valid PKR price from 0 to 10,000,000.");
      return;
    }
    const priceText = price === null ? "" : `, price preview PKR ${price.toLocaleString("en-PK")}`;
    setNotice(`${selectedIds.length} product(s) selected for ${status.toLowerCase()}${priceText}. No API was called.`);
    setError("");
  }

  return (
    <section className="space-y-4 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
      <div>
        <p className="store-eyebrow">Bulk tools / preview</p>
        <h3 className="mt-2 text-lg font-semibold">Bulk status & price toolbar</h3>
        <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Select from products in the current inventory feed. This preview does not save product status or prices.</p>
      </div>
      {products.length === 0 ? (
        <p className="border border-dashed border-[var(--line-strong)] p-4 text-sm text-[var(--muted)]">No product rows are available for this preview.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {products.map((product) => (
            <label key={product.product_id} className="flex min-h-12 items-center gap-3 border border-[var(--line)] bg-[var(--surface)] px-3 text-xs">
              <input type="checkbox" checked={selectedIds.includes(product.product_id)} onChange={() => toggleProduct(product.product_id)} className="h-4 w-4 accent-[var(--accent)]" />
              <span className="min-w-0 flex-1 truncate font-semibold">{product.title}</span>
              <span className="shrink-0 tabular-nums text-[var(--muted)]">{formatPkr(product.price_pkr)}</span>
            </label>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block space-y-1.5 text-xs font-semibold">Preview status
          <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
            {["Active", "Draft", "Archived"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="block space-y-1.5 text-xs font-semibold">Preview price (PKR, optional)
          <input type="number" min="0" max="10000000" step="1" value={priceDraft} onChange={(event) => setPriceDraft(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" />
        </label>
        <button type="button" onClick={previewBulkChange} className="btn-secondary min-h-11">Preview selection</button>
      </div>
      {error && <p role="alert" className="text-xs text-red-900">{error}</p>}
      {notice && <p role="status" className="text-xs text-emerald-900">{notice}</p>}
    </section>
  );
}

function RunwayCmsWorkspace() {
  const [selectedId, setSelectedId] = useState(RUNWAY_LOOKS[0]?.id ?? "");
  const [pins, setPins] = useState<Record<string, { x: number; y: number }>>({});
  const [layerOrder, setLayerOrder] = useState("Outer layer → base → trousers");
  const [bundleEnabled, setBundleEnabled] = useState(true);
  const [published, setPublished] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState("");
  const look = RUNWAY_LOOKS.find((item) => item.id === selectedId) ?? RUNWAY_LOOKS[0];

  if (!look) return <p className="border border-[var(--line)] p-5 text-sm">No local runway looks are configured.</p>;

  function setPin(pieceId: string, axis: "x" | "y", value: number) {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(100, value));
    setPins((current) => {
      const defaultPin = look.pieces.find((piece) => piece.id === pieceId)?.pin;
      if (!defaultPin) return current;
      const currentPin = current[pieceId] ?? defaultPin;
      return { ...current, [pieceId]: { ...currentPin, [axis]: next } };
    });
  }

  return (
    <div className="space-y-5">
      <PanelHeading eyebrow="Admin / Styling content" title="Runway & outfit builder CMS" description="Manage the six local runway looks, inspect and adjust pin coordinates, and preview layer ordering. Edits are session-only prototypes and do not alter the published runway data." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
        <section className="space-y-4 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs font-semibold">Look
              <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="ml-2 min-h-11 max-w-[220px] border border-[var(--line)] bg-[var(--surface-elevated)] px-3">
                {RUNWAY_LOOKS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <span className="border border-[var(--line)] px-2 py-1 text-[10px] font-bold uppercase">{RUNWAY_LOOKS.length} / 6 looks</span>
          </div>
          <div className="relative mx-auto h-[390px] w-full max-w-[320px] overflow-hidden border border-[var(--line)] bg-[var(--surface)]">
            <div className="absolute inset-0 mx-auto h-full w-[220px] [&_svg]:h-full [&_svg]:w-full">
              <RunwayFigure look={look} alt={`${look.name} CMS preview`} />
            </div>
            {look.pieces.map((piece) => {
              const pin = pins[piece.id] ?? piece.pin;
              return (
                <span key={piece.id} title={`${piece.name}: ${pin.x}%, ${pin.y}%`} className="absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[var(--accent)] text-[10px] font-bold text-white shadow" style={{ left: `${pin.x}%`, top: `${pin.y}%` }}>
                  {look.pieces.indexOf(piece) + 1}
                </span>
              );
            })}
          </div>
          <label className="block space-y-2 text-xs font-semibold">Layer / sprite order metadata
            <select value={layerOrder} onChange={(event) => setLayerOrder(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
              {["Outer layer → base → trousers", "Base → outer layer → trousers", "Kurta → trousers → footwear", "Accessories → outer layer → base"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="flex min-h-11 items-center justify-between gap-3 border-t border-[var(--line)] pt-3 text-xs font-semibold">
            Show bundle badge in preview
            <input type="checkbox" checked={bundleEnabled} onChange={(event) => setBundleEnabled(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          </label>
          <label className="flex min-h-11 items-center justify-between gap-3 text-xs font-semibold">
            Published state preview
            <input type="checkbox" checked={published[look.id] ?? true} onChange={(event) => setPublished((current) => ({ ...current, [look.id]: event.target.checked }))} className="h-4 w-4 accent-[var(--accent)]" />
          </label>
          <button type="button" onClick={() => setNotice(`${look.name} preview updated in memory only. Published runway data is unchanged.`)} className="btn-primary min-h-11 w-full">Save CMS preview</button>
          {notice && <p role="status" className="text-xs text-emerald-900">{notice}</p>}
        </section>

        <section className="space-y-3">
          <div><p className="store-eyebrow">{look.edit}</p><h3 className="mt-2 text-lg font-semibold">{look.name}</h3><p className="mt-2 text-sm text-[var(--muted)]">{look.description}</p></div>
          <div className="space-y-3">
            {look.pieces.map((piece, index) => {
              const pin = pins[piece.id] ?? piece.pin;
              return (
                <article key={piece.id} className="grid gap-3 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:grid-cols-[minmax(0,1fr)_100px_100px] sm:items-end">
                  <div><p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">Pin {index + 1} · {piece.kind}</p><h4 className="mt-1 font-semibold">{piece.name}</h4><p className="mt-1 text-xs text-[var(--muted)]">{piece.colorName} · {formatPkr(piece.pricePkr)}</p></div>
                  <label className="space-y-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">X coordinate %
                    <input type="number" min="0" max="100" step="1" value={pin.x} onChange={(event) => setPin(piece.id, "x", Number(event.target.value))} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-2 text-sm text-[var(--ink)]" />
                  </label>
                  <label className="space-y-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">Y coordinate %
                    <input type="number" min="0" max="100" step="1" value={pin.y} onChange={(event) => setPin(piece.id, "y", Number(event.target.value))} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-2 text-sm text-[var(--ink)]" />
                  </label>
                </article>
              );
            })}
          </div>
          <p className="border border-dashed border-[var(--line-strong)] p-4 text-xs leading-5 text-[var(--muted)]">
            Layer preview: <strong>{layerOrder}</strong>. The existing Outfit Builder uses real active products and variants; this CMS sample does not overwrite that catalog.
          </p>
        </section>
      </div>
    </div>
  );
}

type ModerationState = "Pending" | "Approved" | "Changes Requested" | "Rejected";
interface ModerationItem {
  id: string;
  title: string;
  category: string;
  state: ModerationState;
  submitted: string;
  description: string;
}

function ModerationWorkspace() {
  const [items, setItems] = useState<ModerationItem[]>([
    { id: "listing-demo-01", title: "Demo listing: charcoal overshirt", category: "Shirts", state: "Pending", submitted: "Preview queue", description: "Sample submission record for reviewing a product title, category, image alt text, and policy checklist." },
    { id: "listing-demo-02", title: "Demo listing: everyday trouser", category: "Trousers", state: "Pending", submitted: "Preview queue", description: "Sample submission record. No customer name, message, or uploaded asset is stored." },
    { id: "listing-demo-03", title: "Demo listing: neutral kurta", category: "Shalwar Kameez", state: "Changes Requested", submitted: "Preview queue", description: "Sample submission record with a note requesting a clearer fabric description." },
  ]);
  const [queue, setQueue] = useState<ModerationState | "All">("Pending");
  const [selected, setSelected] = useState<ModerationItem | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const visible = items.filter((item) => queue === "All" || item.state === queue);

  function review(next: ModerationState) {
    if (!selected) return;
    if (next !== "Approved" && reason.trim().length < 4) {
      setError("Add a short reason before requesting changes or rejecting this sample.");
      return;
    }
    setItems((current) => current.map((item) => item.id === selected.id ? { ...item, state: next } : item));
    setNotice(`${selected.title}: ${next.toLowerCase()} in this local preview only.`);
    setSelected(null);
    setReason("");
    setError("");
  }

  return (
    <div className="space-y-5">
      <PanelHeading eyebrow="Admin / Marketplace operations" title="Moderation queue" description="This OLX-style review flow uses sample records only. Approval, rejection, and change requests do not publish or alter any real listing." />
      {notice && <p role="status" className="border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-2">
        {(["Pending", "Approved", "Changes Requested", "Rejected", "All"] as const).map((state) => (
          <button key={state} type="button" aria-pressed={queue === state} onClick={() => setQueue(state)} className={`min-h-11 shrink-0 border px-3 text-xs font-semibold ${queue === state ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--line)] bg-[var(--surface-elevated)]"}`}>{state} <span className="ml-1 opacity-70">({items.filter((item) => state === "All" || item.state === state).length})</span></button>
        ))}
      </div>
      {visible.length === 0 ? (
        <div className="border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">No sample listings in this queue.</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visible.map((item) => (
            <article key={item.id} className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <div className="flex gap-3">
                <div role="img" aria-label="Sample media preview placeholder" className="flex h-24 w-20 shrink-0 items-center justify-center border border-[var(--line)] bg-[var(--surface-soft)]"><Package size={22} className="text-[var(--muted)]" aria-hidden="true" /></div>
                <div className="min-w-0 flex-1"><p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">{item.category} · {item.submitted}</p><h3 className="mt-2 font-semibold">{item.title}</h3><p className="mt-2 line-clamp-3 text-xs leading-5 text-[var(--muted)]">{item.description}</p><span className="mt-3 inline-flex border border-[var(--line)] px-2 py-1 text-[10px] font-bold uppercase">{item.state}</span></div>
              </div>
              <button type="button" onClick={() => { setSelected(item); setReason(""); setError(""); }} className="mt-4 min-h-11 w-full border border-[var(--line)] text-xs font-semibold hover:border-[var(--ink)]">Review sample</button>
            </article>
          ))}
        </div>
      )}
      {selected && (
        <RunwayDialog title={`Review ${selected.title}`} onClose={() => setSelected(null)} className="w-full max-w-xl p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3"><div><p className="store-eyebrow">Split review / demo</p><h3 className="mt-2 text-lg font-semibold">{selected.title}</h3></div><button type="button" aria-label="Close review" onClick={() => setSelected(null)} className="flex h-11 w-11 items-center justify-center border border-[var(--line)]"><X size={16} aria-hidden="true" /></button></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-[140px_1fr]">
            <div role="img" aria-label="Sample media preview placeholder" className="flex min-h-40 items-center justify-center border border-[var(--line)] bg-[var(--surface-soft)]"><Package size={28} className="text-[var(--muted)]" aria-hidden="true" /></div>
            <div><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Review checklist</p><ul className="mt-2 space-y-2 text-sm"><li>✓ Category is present</li><li>✓ Title is readable</li><li>✓ Image alt text review needed</li><li>✓ Price and stock are not verified here</li></ul><p className="mt-4 text-xs leading-5 text-[var(--muted)]">{selected.description}</p></div>
          </div>
          <label htmlFor="moderation-reason" className="mt-5 block text-xs font-semibold">Reason / reviewer note</label>
          <textarea id="moderation-reason" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={400} rows={3} className="mt-2 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-sm" placeholder="Required for changes requested or rejection" />
          {error && <p role="alert" className="mt-2 text-xs text-red-900">{error}</p>}
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <button type="button" onClick={() => review("Approved")} className="min-h-11 border border-emerald-800/30 bg-emerald-50 px-3 text-xs font-semibold text-emerald-900">Approve sample</button>
            <button type="button" onClick={() => review("Changes Requested")} className="min-h-11 border border-amber-800/30 bg-amber-50 px-3 text-xs font-semibold text-amber-900">Request changes</button>
            <button type="button" onClick={() => review("Rejected")} className="min-h-11 border border-red-800/30 bg-red-50 px-3 text-xs font-semibold text-red-900">Reject sample</button>
          </div>
        </RunwayDialog>
      )}
    </div>
  );
}

function AuditAppearanceWorkspace() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [density, setDensity] = useState("Comfortable");
  const [viewport, setViewport] = useState("Checking…");
  const auditRows = [
    ["Prototype", "Dashboard tab layout reviewed", "Read-only sample"],
    ["Prototype", "Runway CMS preview pin adjusted", "Session only"],
    ["Existing store", "Product and shipping settings", "Existing API-managed"],
  ];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setReducedMotion(motion);
      setViewport(`${window.innerWidth} × ${window.innerHeight}px`);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="space-y-5">
      <PanelHeading eyebrow="Admin / Quality" title="UI audit log & appearance" description="The audit list is read-only sample content; this project has no persistent audit-log endpoint. Appearance controls preview local settings and do not alter the global storefront theme." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,.8fr)]">
        <section className="overflow-x-auto border border-[var(--line)] bg-[var(--surface-elevated)]">
          <h3 className="border-b border-[var(--line)] p-4 font-semibold">UI audit log · sample</h3>
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="bg-[var(--surface)] text-[10px] uppercase tracking-wider text-[var(--muted)]"><tr><th className="px-4 py-3">Actor</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Target</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{auditRows.map((row, index) => <tr key={index}><td className="px-4 py-3">Admin demo</td><td className="px-4 py-3">{row[1]}</td><td className="px-4 py-3 text-xs text-[var(--muted)]">{row[2]}</td></tr>)}</tbody>
          </table>
          <p className="p-4 text-[10px] text-[var(--muted)]">No real actor, customer, or audit event data is fabricated here.</p>
        </section>
        <section className="space-y-3 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
          <div><p className="store-eyebrow">Appearance check</p><h3 className="mt-2 font-semibold">W-Style alignment preview</h3></div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="border border-[var(--line)] p-3"><span className="text-[var(--muted)]">Palette</span><p className="mt-1 font-semibold">Cream · ink · accent</p></div>
            <div className="border border-[var(--line)] p-3"><span className="text-[var(--muted)]">Viewport</span><p className="mt-1 font-semibold tabular-nums">{viewport}</p></div>
            <div className="border border-[var(--line)] p-3"><span className="text-[var(--muted)]">Motion preference</span><p className="mt-1 font-semibold">{reducedMotion ? "Reduced motion requested" : "Standard motion"}</p></div>
            <div className="border border-[var(--line)] p-3"><span className="text-[var(--muted)]">Current density</span><p className="mt-1 font-semibold">{density}</p></div>
          </div>
          <label className="block space-y-2 text-xs font-semibold">Local density preview
            <select value={density} onChange={(event) => setDensity(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm"><option>Comfortable</option><option>Compact</option></select>
          </label>
          <button type="button" onClick={() => setReducedMotion((current) => !current)} aria-pressed={reducedMotion} className="min-h-11 w-full border border-[var(--line)] text-xs font-semibold">Toggle reduced-motion preview</button>
          <div className="flex gap-2 rounded-sm border border-[var(--line)] bg-[var(--surface)] p-3"><span className="h-5 w-5 shrink-0 bg-[var(--accent)]" /><span className="h-5 w-5 shrink-0 bg-[var(--ink)]" /><span className="h-5 w-5 shrink-0 bg-[var(--surface-soft)]" /><span className="text-[10px] text-[var(--muted)]">Existing theme tokens, no global style mutation.</span></div>
        </section>
      </div>
    </div>
  );
}

export function AdminPortalWorkspace({
  adminUserId,
  adminEmail,
  orders,
  variants,
  demoMode = false,
}: {
  adminUserId: number;
  adminEmail: string;
  orders: AdminOrderRow[];
  variants: AdminVariantRow[];
  demoMode?: boolean;
}) {
  const [unlocked, setUnlocked] = useState(demoMode);
  const [passcode, setPasscode] = useState("");
  const [gateError, setGateError] = useState("");
  const [section, setSection] = useState<AdminSection>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passcode.trim().length < 4) {
      setGateError("Enter at least four characters to open this local UI preview.");
      return;
    }
    setGateError("");
    setPasscode("");
    setUnlocked(true);
  }

  if (!unlocked) {
    return (
      <main className="container-store flex min-h-[65vh] items-center justify-center py-10">
        <section className="w-full max-w-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-soft)] sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center border border-[var(--line)] bg-[var(--surface)]"><LockKeyhole size={21} aria-hidden="true" /></div>
          <p className="store-eyebrow mt-5">W-STYLE / ADMIN PORTAL</p>
          <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">Open admin preview</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
            {demoMode
              ? "This is a public UI preview with sample data only. It does not connect to store accounts or save changes."
              : "Your account has already passed the existing server-side admin role check. This additional passcode field is a non-secure frontend demo gate: any four or more characters unlock this browser session; nothing is stored or sent."}
          </p>
          <form onSubmit={unlock} className="mt-6 space-y-3">
            <label htmlFor="admin-demo-passcode" className="block text-xs font-semibold">Demo passcode</label>
            <input
              id="admin-demo-passcode"
              type="password"
              autoComplete="off"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value.slice(0, 120))}
              className="min-h-12 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm outline-none focus:border-[var(--ink)]"
              aria-describedby="admin-gate-note"
            />
            <p id="admin-gate-note" className="text-[10px] leading-5 text-[var(--muted)]">Do not enter or reuse a real account password here.</p>
            {gateError && <p role="alert" className="text-xs text-red-900">{gateError}</p>}
            <button type="submit" className="btn-primary min-h-12 w-full">Unlock UI preview</button>
          </form>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/" className="btn-secondary min-h-11">Preview storefront</Link>
            <Link href="/dashboard" className="btn-secondary min-h-11">Customer view</Link>
          </div>
        </section>
      </main>
    );
  }

  function navigate(next: AdminSection) {
    setSection(next);
    setSidebarOpen(false);
  }

  return (
    <main className="container-store min-w-0 py-6 sm:py-9">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <p className="store-eyebrow">W-STYLE / ADMIN WORKSPACE</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Admin dashboard</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {demoMode ? "Demo portal · sample data only" : `Signed in as ${adminEmail}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/" className="btn-secondary min-h-11"><ArrowUpRight size={15} aria-hidden="true" /> Preview storefront</Link>
          <Link href={demoMode ? "/login" : "/dashboard"} className="btn-secondary min-h-11">{demoMode ? "Sign in" : "Customer view"}</Link>
          {!demoMode && <button type="button" onClick={() => setUnlocked(false)} className="btn-secondary min-h-11"><LogOut size={15} aria-hidden="true" /> Lock preview</button>}
          {demoMode
            ? <Link href="/login" className="btn-primary min-h-11">Exit preview</Link>
            : <form action="/api/auth/logout" method="post"><button type="submit" className="btn-primary min-h-11">Sign out</button></form>}
        </div>
      </header>

      <div className="mb-5 flex items-center justify-between gap-3 border border-amber-900/20 bg-amber-50 px-4 py-3 text-xs text-amber-950">
        <span><strong>{demoMode ? "Demo preview:" : "Prototype notice:"}</strong> {demoMode
          ? "all displayed records are fictional; no live store APIs are called in this preview, and edits stay local."
          : "new analytics and workflow panels are local UI demos. Existing product, promotion, inventory, order, and user-role tools retain their current API behavior."}</span>
        <ShieldCheck size={18} className="shrink-0" aria-hidden="true" />
      </div>

      <button type="button" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((open) => !open)} className="mb-3 inline-flex min-h-11 items-center gap-2 border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold lg:hidden">
        <LayoutDashboard size={16} aria-hidden="true" /> {sidebarOpen ? "Close sections" : "Admin sections"}
      </button>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[245px_minmax(0,1fr)] xl:gap-7">
        <aside className={`${sidebarOpen ? "block" : "hidden"} lg:block`}>
          <nav aria-label="Admin sections" className="scrollbar-hide sticky top-28 flex max-h-[calc(100vh-8rem)] flex-col gap-1 overflow-y-auto border border-[var(--line)] bg-[var(--surface)] p-2">
            {adminSections.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" aria-current={section === id ? "page" : undefined} onClick={() => navigate(id)} className={`flex min-h-11 shrink-0 items-center gap-3 px-3 text-left text-xs font-semibold transition-colors ${section === id ? "bg-[var(--ink)] text-white" : "text-[var(--muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"}`}>
                <Icon size={16} aria-hidden="true" /> <span className="min-w-0 flex-1">{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="min-w-0" aria-live="polite">
          {section === "overview" && <AdminOverview orders={orders} variants={variants} onNavigate={navigate} demoMode={demoMode} />}
          {section === "users" && <AdminUsersDirectory adminUserId={adminUserId} demoMode={demoMode} />}
          {section === "reviews" && (demoMode ? <PreviewManage key="reviews" group="reviews" /> : <ReviewsFeedbackWorkspace />)}
          {section === "catalog" && (
            <div className="space-y-6">
              <PanelHeading eyebrow="Admin / Commerce operations" title="Catalog & variants" description={demoMode
                ? "Preview product and category images, edit sample records, and try local add/remove controls. Nothing is uploaded or published."
                : "Add and edit products, manage product and category images, update collections, and remove products from the storefront while preserving order history."} />
              {demoMode ? <PreviewManage key="catalog" group="catalog" /> : <AdminProductManager demoMode={demoMode} />}
              {!demoMode && <BulkCatalogPreview variants={variants} />}
              <details className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
                <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">{demoMode ? "Sample COD orders and variant stock controls" : "Existing COD order queue and variant stock controls"}</summary>
                <p className="mb-4 text-xs leading-5 text-[var(--muted)]">{demoMode ? "Change order status or quantities locally to preview the workflow." : "These are the existing API-connected admin controls, preserved from the original dashboard."}</p>
                <AdminInventoryTable initialOrders={orders} initialVariants={variants} demoMode={demoMode} />
              </details>
            </div>
          )}
          {section === "offers" && (demoMode ? <PreviewManage key="offers" group="offers" /> : <DemoOfferWorkspace demoMode={demoMode} />)}
          {section === "revenue" && <RevenueWorkspace />}
          {section === "stock" && <LowStockWorkspace variants={variants} />}
          {section === "runway" && <div className="space-y-6">{demoMode && <PreviewManage key="runway" group="runway" />}<RunwayCmsWorkspace /></div>}
          {section === "moderation" && <ModerationWorkspace />}
          {section === "audit" && <AuditAppearanceWorkspace />}
        </section>
      </div>
    </main>
  );
}
