
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type SubscribeStatus = {
  message: string;
  type: "success" | "error";
} | null;

const footerLinks = {
  collections: [
    { label: "Shalwar Kameez", href: "/collections/shalwar-kameez" },
    { label: "Shirts", href: "/collections/shirts" },
    { label: "Trousers", href: "/collections/trousers" },
    { label: "All Products", href: "/products" },
  ],
  support: [
    { label: "Track Your Order", href: "/track-order" },
    { label: "Shipping & Payments Policy", href: "/policies" },
    { label: "Customer Dashboard", href: "/dashboard" },
  ],
};

export function SiteFooter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<SubscribeStatus>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    setStatus(null);

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.ok) {
        setEmail("");
        setStatus({
          message: "You're subscribed to W-Style updates.",
          type: "success",
        });
      } else {
        setStatus({
          message:
            data?.error ||
            "We couldn't process your subscription. Please try again.",
          type: "error",
        });
      }
    } catch {
      setStatus({
        message: "Something went wrong. Please try again.",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const linkClass =
    "w-fit text-[13px] leading-relaxed text-[var(--muted)] transition-colors duration-200 hover:text-[var(--ink)] focus-visible:outline-none focus-visible:text-[var(--ink)] focus-visible:underline focus-visible:underline-offset-4";

  return (
    <footer className="mt-16 border-t border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] sm:mt-20">
      <div className="container-store">
        {/* MAIN FOOTER */}
        <div className="grid min-w-0 grid-cols-1 gap-9 py-10 sm:grid-cols-2 sm:gap-12 sm:py-12 sm:gap-12 lg:grid-cols-[1.35fr_0.8fr_0.8fr_1.35fr] lg:gap-10 lg:py-20">

          {/* BRAND */}
          <div className="min-w-0 max-w-sm">
            <Link
              href="/"
              aria-label="W-Style homepage"
              className="group inline-flex flex-col"
            >
              <span className="font-serif text-[27px] font-normal leading-none tracking-[-0.035em] transition-opacity duration-200 group-hover:opacity-65">
                W-STYLE
              </span>

              <span className="mt-2 text-[9px] font-medium uppercase tracking-[0.28em] text-[var(--muted)]">
                Modern Menswear
              </span>
            </Link>

            <p className="mt-6 max-w-[290px] text-[13px] leading-7 text-[var(--muted)]">
              Modern Pakistani menswear, designed for effortless style,
              everyday comfort and lasting wear.
            </p>

            <div className="mt-7 flex items-center gap-3">
              <span className="h-px w-8 bg-[var(--accent)]" />

              <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[var(--subtle)]">
                Made for everyday confidence.
              </p>
            </div>
          </div>

          {/* SHOP */}
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
              Shop
            </h2>

            <nav
              aria-label="Shop collections"
              className="mt-7 flex flex-col items-start gap-4"
            >
              {footerLinks.collections.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={linkClass}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* CUSTOMER CARE */}
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
              Customer Care
            </h2>

            <nav
              aria-label="Customer support"
              className="mt-7 flex flex-col items-start gap-4"
            >
              {footerLinks.support.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={linkClass}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* NEWSLETTER */}
          <div className="min-w-0 max-w-md">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
              Stay in the know
            </h2>

            <p className="mt-5 text-[13px] leading-7 text-[var(--muted)]">
              Get updates about new collections, fresh arrivals and
              exclusive W-Style drops.
            </p>

            <form onSubmit={onSubscribe} className="mt-7">
              <label htmlFor="footer-email" className="sr-only">
                Email address
              </label>

              <div className="flex min-h-[50px] min-w-0 border-b border-[var(--line-strong)] transition-colors duration-300 focus-within:border-[var(--accent)]">
                <input
                  id="footer-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Your email address"
                  disabled={submitting}
                  aria-describedby={
                    status ? "footer-subscribe-status" : undefined
                  }
                  className="min-w-0 flex-1 bg-transparent px-1 text-[13px] text-[var(--ink)] outline-none placeholder:text-[var(--subtle)] disabled:opacity-50"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-w-[76px] items-center justify-end gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink)] transition-all duration-200 hover:gap-3 hover:opacity-60 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {submitting ? "Joining..." : "Join"}

                  {!submitting && (
                    <span aria-hidden="true" className="text-base">
                      →
                    </span>
                  )}
                </button>
              </div>

              {status && (
                <p
                  id="footer-subscribe-status"
                  role={status.type === "error" ? "alert" : "status"}
                  aria-live="polite"
                  className={`mt-3 text-xs leading-5 ${
                    status.type === "success"
                      ? "text-[var(--success)]"
                      : "text-[var(--danger)]"
                  }`}
                >
                  {status.message}
                </p>
              )}
            </form>

            <p className="mt-4 text-[11px] leading-5 text-[var(--subtle)]">
              By subscribing, you agree to receive updates from W-Style.
            </p>
          </div>
        </div>

        {/* FOOTER BOTTOM */}
        <div className="flex flex-col gap-3 border-t border-[var(--line)] py-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
          <p className="text-[11px] text-[var(--muted)]">
            © 2026 W-Style. All rights reserved.
          </p>

          <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-[var(--subtle)]">
            Pakistani Menswear · Cash on Delivery
          </p>

          <Link
            href="/"
            className="w-fit text-[11px] font-medium text-[var(--muted)] transition-colors duration-200 hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            Back to top ↑
          </Link>
        </div>
      </div>
    </footer>
  );
}
