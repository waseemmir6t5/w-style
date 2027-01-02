"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { RunwayDialog } from "@/components/runway/RunwayDialog";

type ReviewStatus = "pending" | "published" | "hidden";
type Review = {
  id: number;
  product_id: number;
  product_title: string;
  product_slug: string;
  user_id: number | null;
  order_id: number | null;
  order_number: string | null;
  author_name: string;
  author_email: string | null;
  rating: number;
  title: string | null;
  body: string;
  status: ReviewStatus;
  admin_reply: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

const statusLabels: Record<ReviewStatus, string> = {
  pending: "Pending",
  published: "Published",
  hidden: "Hidden",
};

export function AdminReviewsManager() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<ReviewStatus | "all">("pending");
  const [selected, setSelected] = useState<Review | null>(null);
  const [reply, setReply] = useState("");
  const [moderationNote, setModerationNote] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadReviews() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/admin/reviews?status=${filter}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = (await response.json()) as {
          ok?: boolean;
          reviews?: Review[];
          error?: string;
        };
        if (!response.ok || data.ok !== true || !Array.isArray(data.reviews)) {
          throw new Error(data.error || "Could not load review queue.");
        }
        setReviews(data.reviews);
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") {
          setError(caught.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadReviews();
    return () => controller.abort();
  }, [filter, refreshKey]);

  function openReview(review: Review) {
    setSelected(review);
    setReply(review.admin_reply ?? "");
    setModerationNote("");
    setError("");
    setNotice("");
  }

  async function saveReview(status: ReviewStatus) {
    if (!selected || busy) return;
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          review_id: selected.id,
          status,
          admin_reply: reply.trim() || null,
          moderation_note: moderationNote.trim(),
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        review?: Pick<Review, "id" | "status" | "admin_reply" | "reviewed_at" | "updated_at">;
        error?: string;
      };
      if (!response.ok || data.ok !== true || !data.review) {
        throw new Error(data.error || "Could not save review changes.");
      }

      setNotice(`Review ${statusLabels[data.review.status].toLowerCase()} and saved.`);
      setSelected((current) => current ? { ...current, ...data.review } : current);
      setRefreshKey((current) => current + 1);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save review changes.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <header>
        <p className="store-eyebrow">Admin / Customer voice</p>
        <h2 className="mt-2 text-2xl font-semibold">Reviews & feedback</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">
          Moderate reviews submitted by signed-in customers with delivered orders. Publishing, hiding, and store replies are recorded in the review event history.
        </p>
      </header>

      {notice && <p role="status" className="border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="border border-red-800/20 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p>}

      <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-2">
        {(["pending", "published", "hidden", "all"] as const).map((status) => (
          <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)} className={`min-h-11 shrink-0 border px-3 text-xs font-semibold ${filter === status ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--line)] bg-[var(--surface-elevated)]"}`}>
            {status === "all" ? "All" : statusLabels[status]}
          </button>
        ))}
        <button type="button" onClick={() => setRefreshKey((current) => current + 1)} disabled={loading} className="min-h-11 shrink-0 border border-[var(--line)] px-3 text-xs font-semibold disabled:opacity-50">
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-[var(--muted)]">Loading review queue…</p>
      ) : reviews.length === 0 ? (
        <div className="border border-dashed border-[var(--line)] p-8 text-center text-sm text-[var(--muted)]">No reviews in this queue.</div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {reviews.map((review) => (
            <article key={review.id} className="space-y-3 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold">{review.product_title}</h3>
                  <p className="mt-1 break-all text-xs text-[var(--muted)]">{review.author_name} · {review.author_email || "Account unavailable"}</p>
                </div>
                <span className="shrink-0 border border-[var(--line)] px-2 py-1 text-[10px] font-bold uppercase">{statusLabels[review.status]}</span>
              </div>
              <div className="flex items-center gap-1 text-[var(--accent-warm)]" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill={index < review.rating ? "currentColor" : "none"} aria-hidden="true" />)}
                <span className="ml-1 text-xs text-[var(--muted)]">{review.rating}/5</span>
              </div>
              <p className="line-clamp-3 text-sm leading-6">{review.title ? `${review.title} — ` : ""}{review.body}</p>
              <p className="text-[10px] text-[var(--muted)]">
                {review.order_number ? `Verified order ${review.order_number}` : "Order reference unavailable"} · {new Date(review.created_at).toLocaleString()}
              </p>
              <button type="button" onClick={() => openReview(review)} className="min-h-11 w-full border border-[var(--line)] text-xs font-semibold hover:border-[var(--ink)]">Review details & action</button>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <RunwayDialog title={`Review: ${selected.product_title}`} onClose={() => setSelected(null)} className="w-full max-w-2xl p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="store-eyebrow">{selected.order_number ? `Verified order ${selected.order_number}` : "Order unavailable"}</p>
              <h3 className="mt-2 text-lg font-semibold">{selected.author_name}</h3>
              <p className="mt-1 break-all text-xs text-[var(--muted)]">{selected.author_email || "Account unavailable"}</p>
            </div>
            <button type="button" aria-label="Close review details" onClick={() => setSelected(null)} className="flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--line)]">×</button>
          </div>
          <div className="mt-4 flex items-center gap-1 text-[var(--accent-warm)]" aria-label={`${selected.rating} out of 5 stars`}>
            {Array.from({ length: 5 }, (_, index) => <Star key={index} size={15} fill={index < selected.rating ? "currentColor" : "none"} aria-hidden="true" />)}
            <span className="ml-1 text-xs text-[var(--muted)]">{selected.rating}/5</span>
          </div>
          {selected.title && <h4 className="mt-4 font-semibold">{selected.title}</h4>}
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{selected.body}</p>
          <label className="mt-5 block space-y-2 text-xs font-semibold">
            Store response
            <textarea value={reply} onChange={(event) => setReply(event.target.value)} maxLength={1000} rows={4} className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-sm font-normal" placeholder="Optional public reply" />
          </label>
          <label className="mt-3 block space-y-2 text-xs font-semibold">
            Moderation note (internal)
            <textarea value={moderationNote} onChange={(event) => setModerationNote(event.target.value)} maxLength={400} rows={2} className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-sm font-normal" placeholder="Optional note recorded in the review history" />
          </label>
          {error && <p role="alert" className="mt-3 text-sm text-red-900">{error}</p>}
          {notice && <p role="status" className="mt-3 text-sm text-emerald-900">{notice}</p>}
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <button type="button" onClick={() => void saveReview("published")} disabled={busy} className="min-h-11 border border-emerald-800/30 bg-emerald-50 px-3 text-xs font-semibold text-emerald-900 disabled:opacity-50">{busy ? "Saving…" : "Publish"}</button>
            <button type="button" onClick={() => void saveReview("hidden")} disabled={busy} className="min-h-11 border border-amber-800/30 bg-amber-50 px-3 text-xs font-semibold text-amber-900 disabled:opacity-50">Hide</button>
            <button type="button" onClick={() => void saveReview("pending")} disabled={busy} className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold disabled:opacity-50">Return to pending</button>
          </div>
        </RunwayDialog>
      )}
    </section>
  );
}
