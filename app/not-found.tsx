import Link from "next/link";
import { ArrowLeft, ArrowRight, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[var(--bg)] px-5 py-16">
      <section className="w-full max-w-2xl text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center bg-[var(--ink)] text-[var(--bg)]">
          <SearchX size={29} />
        </div>
        <p className="mt-7 text-[11px] font-black uppercase tracking-[0.3em] text-[var(--accent)]">
          W-Style / Error 404
        </p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-[var(--ink)] sm:text-6xl">
          Lost your way<span className="text-[var(--accent)]">?</span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[var(--muted)]">
          This page, product or collection couldn&apos;t be found. Let&apos;s get you back to discovering your next favourite look.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--ink)] px-7 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent)]"
          >
            <ArrowLeft size={15} />
            Back to home
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-12 items-center justify-center gap-2 border border-[var(--ink)] px-7 text-xs font-bold uppercase tracking-wider text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-white"
          >
            Explore collection
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </main>
  );
}