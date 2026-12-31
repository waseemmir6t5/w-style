import { ShoppingBag } from "lucide-react";

export default function Loading() {
  return (
    <main role="status" aria-live="polite" className="flex min-h-[65vh] items-center justify-center bg-[var(--bg)] px-5">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center bg-[var(--ink)] text-[var(--bg)]">
          <ShoppingBag size={25} />
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[var(--accent)]">W-Style</p>
          <p className="mt-2 text-xl font-black text-[var(--ink)]">Preparing your experience</p>
          <p className="mt-2 text-sm text-[var(--muted)]">Just a moment while everything loads.</p>
        </div>
        <div className="mx-auto h-1 w-full overflow-hidden bg-[var(--line-strong)]">
          <div className="h-full w-1/3 animate-pulse bg-[var(--accent)]" />
        </div>
      </div>
    </main>
  );
}