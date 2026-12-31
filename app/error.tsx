"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-[var(--bg)] px-5 py-16">
      <section className="w-full max-w-xl border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-7 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center bg-[#F8E8E7] text-[var(--accent)]">
          <AlertCircle size={27} />
        </div>
        <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">W-Style / System Notice</p>
        <h1 className="mt-3 text-2xl font-black tracking-tight text-[var(--ink)] sm:text-3xl">
          Something went wrong.
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[var(--muted)]">
          We couldn&apos;t load this page properly. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--ink)] px-7 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent)]"
        >
          <RefreshCw size={15} />
          Try again
        </button>
        {error.digest && (
          <p className="mt-5 text-[10px] text-[#9A9388]">
            Reference: {error.digest}
          </p>
        )}
      </section>
    </main>
  );
}