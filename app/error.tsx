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
    <main className="flex min-h-[65vh] items-center justify-center bg-[#F4F0E8] px-5 py-16">
      <section className="w-full max-w-xl border border-[#D8D1C5] bg-[#FFFDF8] p-7 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center bg-[#F8E8E7] text-[#A52B32]">
          <AlertCircle size={27} />
        </div>
        <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.25em] text-[#A52B32]">W-Style / System Notice</p>
        <h1 className="mt-3 text-2xl font-black tracking-tight text-[#171717] sm:text-3xl">
          Something went wrong.
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#6A655E]">
          We couldn&apos;t load this page properly. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 bg-[#171717] px-7 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#A52B32]"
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