import Link from "next/link";
import { ArrowLeft, ArrowRight, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#F4F0E8] px-5 py-16">
      <section className="w-full max-w-2xl text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center bg-[#171717] text-[#F4F0E8]">
          <SearchX size={29} />
        </div>
        <p className="mt-7 text-[11px] font-black uppercase tracking-[0.3em] text-[#A52B32]">
          W-Style / Error 404
        </p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-[#171717] sm:text-6xl">
          Lost your way<span className="text-[#A52B32]">?</span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#6A655E]">
          This page, product or collection couldn&apos;t be found. Let&apos;s get you back to discovering your next favourite look.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#171717] px-7 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#A52B32]"
          >
            <ArrowLeft size={15} />
            Back to home
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-12 items-center justify-center gap-2 border border-[#171717] px-7 text-xs font-bold uppercase tracking-wider text-[#171717] transition-colors hover:bg-[#171717] hover:text-white"
          >
            Explore collection
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </main>
  );
}