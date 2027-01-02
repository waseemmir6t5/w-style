"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Star } from "lucide-react";

type Review = {
  id: number;
  rating: number;
  title: string | null;
  body: string;
  admin_reply: string | null;
  created_at: string;
};

type Eligibility = {
  can_review: boolean;
  reason: "sign_in" | "purchase_required" | "already_submitted" | "eligible";
  existing_status?: string;
};

type ReviewsResponse = {
  ok?: boolean;
  reviews?: Review[];
  summary?: { count: number; average_rating: number };
  eligibility?: Eligibility;
  error?: string;
};

export function ProductReviews({ productSlug }: { productSlug: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState({ count: 0, average_rating: 0 });
  const [eligibility, setEligibility] = useState<Eligibility | null>(null);
  const [rating, setRating] = useState("5");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `/api/products/${encodeURIComponent(productSlug)}/reviews`,
          { cache: "no-store", signal: controller.signal }
        );
        const data = (await response.json()) as ReviewsResponse;
        if (!response.ok || data.ok !== true || !Array.isArray(data.reviews) || !data.summary || !data.eligibility) {
          throw new Error(data.error || "Could not load product reviews.");
        }
        setReviews(data.reviews);
        setSummary(data.summary);
        setEligibility(data.eligibility);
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
  }, [productSlug, refreshKey]);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(productSlug)}/reviews`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating: Number(rating), title, body }),
        }
      );
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || data.ok !== true) {
        throw new Error(data.error || "Could not submit your review.");
      }

      setTitle("");
      setBody("");
      setNotice("Thank you. Your review was submitted and is waiting for moderation.");
      setRefreshKey((current) => current + 1);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not submit your review.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-10 border-t border-[var(--line)] pt-8" aria-labelledby="product-reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Verified customer feedback</p>
          <h2 id="product-reviews-heading" className="mt-2 text-xl font-semibold">Reviews</h2>
        </div>
        {!loading && !error && (
          <div className="flex items-center gap-2 text-sm" aria-label={`${summary.average_rating.toFixed(1)} out of 5 from ${summary.count} reviews`}>
            <Star size={16} fill="currentColor" className="text-[var(--accent-warm)]" aria-hidden="true" />
            <strong>{summary.average_rating.toFixed(1)}</strong>
            <span className="text-xs text-[var(--muted)]">({summary.count})</span>
          </div>
        )}
      </div>

      {error && <p role="alert" className="mt-4 border border-red-800/20 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p>}
      {notice && <p role="status" className="mt-4 border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}

      {loading ? (
        <p className="mt-5 text-sm text-[var(--muted)]" aria-live="polite">Loading reviews…</p>
      ) : error ? null : reviews.length === 0 ? (
        <p className="mt-5 border border-dashed border-[var(--line)] p-5 text-sm text-[var(--muted)]">No published reviews yet.</p>
      ) : (
        <div className="mt-5 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {reviews.map((review) => (
            <article key={review.id} className="py-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-[var(--accent-warm)]" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} size={14} fill={index < review.rating ? "currentColor" : "none"} aria-hidden="true" />
                  ))}
                  <span className="ml-1 text-xs font-semibold text-[var(--ink)]">{review.rating}/5</span>
                </div>
                <time dateTime={review.created_at} className="text-[10px] text-[var(--muted)]">
                  {new Date(review.created_at).toLocaleDateString()}
                </time>
              </div>
              {review.title && <h3 className="mt-3 text-sm font-semibold">{review.title}</h3>}
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--muted)]">{review.body}</p>
              <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">Verified buyer</p>
              {review.admin_reply && (
                <div className="mt-4 border-l-2 border-[var(--accent)] pl-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider">Store response</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-[var(--muted)]">{review.admin_reply}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {!loading && eligibility?.can_review && (
        <form onSubmit={submitReview} className="mt-7 space-y-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5">
          <h3 className="text-sm font-semibold">Share your experience</h3>
          <label className="block space-y-2 text-xs font-semibold">
            Rating
            <select value={rating} onChange={(event) => setRating(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
              {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5 stars</option>)}
            </select>
          </label>
          <label className="block space-y-2 text-xs font-semibold">
            Review title (optional)
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" />
          </label>
          <label className="block space-y-2 text-xs font-semibold">
            Your review
            <textarea required value={body} onChange={(event) => setBody(event.target.value)} minLength={15} maxLength={2000} rows={4} className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-sm" />
            <span className="font-normal text-[var(--muted)]">{body.trim().length}/2000 characters · at least 15 required</span>
          </label>
          <button type="submit" disabled={submitting} className="btn-primary min-h-11 w-full disabled:opacity-60">
            {submitting ? "Submitting…" : "Submit review"}
          </button>
          <p className="text-[10px] leading-5 text-[var(--muted)]">Reviews are accepted from signed-in customers with a delivered order for this product and appear publicly after admin approval.</p>
        </form>
      )}

      {!loading && eligibility?.reason === "sign_in" && (
        <p className="mt-6 text-xs text-[var(--muted)]"><Link href="/login" className="font-semibold underline underline-offset-4">Sign in</Link> and complete a delivered order to submit a verified review.</p>
      )}
      {!loading && eligibility?.reason === "purchase_required" && (
        <p className="mt-6 text-xs text-[var(--muted)]">Only signed-in customers with a delivered order for this product can submit a review.</p>
      )}
      {!loading && eligibility?.reason === "already_submitted" && (
        <p className="mt-6 text-xs text-[var(--muted)]">
          You have already submitted a review for this product
          {eligibility.existing_status === "pending" ? "; it is awaiting moderation." : "."}
        </p>
      )}
    </section>
  );
}
