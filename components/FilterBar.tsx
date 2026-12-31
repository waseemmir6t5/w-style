"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Option = [string, string];
const HEX: Record<string, string> = { Black: "#111111", White: "#ffffff", Navy: "#1e2a44", Blue: "#3b5b8c", Brown: "#6b4226", Olive: "#556b2f", Grey: "#888888", Assorted: "#c9c9c9" };

export function FilterBar(props: {
  action: string;
  values: { q: string; size: string; color: string; price: string; sort: string; sale: boolean; stock: boolean };
  sizes: string[];
  colors: string[];
  prices: Option[];
  sorts: Option[];
}) {
  const v = props.values;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function go(change: Partial<typeof v>) {
    const next = { ...v, ...change };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value && value !== "featured") params.set(key, value === true ? "1" : String(value));
    }
    startTransition(() => router.push(props.action + "?" + params.toString(), { scroll: false }));
  }

  const count = [v.size, v.color, v.price, v.sale, v.stock].filter(Boolean).length;
  const chip = (on: boolean) => "border px-4 py-3 text-sm font-semibold tracking-wide transition-all duration-300 active:scale-95 " + (on ? "border-[#171717] bg-[#171717] text-white shadow-md" : "border-[#DDD7CC] bg-[#FFFDF8] text-[#171717] hover:border-[#A52B32] hover:text-[#A52B32]");

  return (
    <div className="w-full min-w-0 space-y-5">
      <form
        key={v.q}
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: String(new FormData(e.currentTarget).get("q") || "").trim() });
        }}
        className="flex w-full min-w-0 overflow-hidden rounded-sm border border-[var(--line)] bg-[var(--surface-elevated)] transition-all duration-300 focus-within:border-[var(--accent)] focus-within:shadow-sm"
      >
        <input
          name="q"
          defaultValue={v.q}
          placeholder="Find your next favourite..."
          aria-label="Search products"
          className="min-w-0 flex-1 bg-transparent px-3 py-4 text-sm outline-none sm:px-5 placeholder:text-[#A49C91]"
        />
        <button
          type="submit"
          className="shrink-0 bg-[var(--ink)] px-4 text-[10px] sm:px-6 font-black uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#A52B32]"
        >
          Search
        </button>
      </form>

      <div className="flex flex-col items-stretch justify-between gap-4 border-y border-[var(--line)] py-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="group inline-flex items-center gap-3 border border-[#171717] bg-[#171717] px-5 py-3 text-[10px] font-black uppercase tracking-[0.18em] text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#A52B32] hover:border-[#A52B32]"
          >
            <span>Filters</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[10px] text-[#171717]">
              {count}
            </span>
          </button>

          {count > 0 && (
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#A52B32]">
              {count} selected
            </span>
          )}
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <span role="status" className="text-[10px] font-semibold uppercase tracking-widest text-[#A52B32]">
            {pending ? "Updating..." : ""}
          </span>
          <label className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#6A655E]">
            Sort by
            <select
              value={v.sort}
              onChange={(e) => go({ sort: e.target.value })}
              className="max-w-[170px] min-w-0 cursor-pointer border border-[var(--line)] bg-[var(--surface-elevated)] px-2 py-3 text-xs font-semibold normal-case tracking-normal text-[var(--ink)] sm:px-3 outline-none transition-colors hover:border-[#A52B32] focus:border-[#A52B32]"
            >
              {props.sorts.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {pending && <div className="h-0.5 w-full animate-pulse bg-[#A52B32]" />}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product filters"
          className="w-filter-backdrop fixed inset-0 z-[70] flex justify-end bg-black/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        >
          <section
            className="w-filter-panel flex h-full w-full max-w-md flex-col bg-[var(--surface)] text-[var(--ink)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-[#DDD7CC] px-6 py-7 sm:px-8">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#A52B32]">
                    W-STYLE / YOUR SELECTION
                  </p>
                  <h2 className="mt-2 text-3xl font-black uppercase tracking-tight">
                    Find your fit.
                  </h2>
                  <p className="mt-2 text-xs text-[#6A655E]">
                    A few little details. The right style.
                  </p>
                </div>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setOpen(false)}
                  aria-label="Close filters"
                  className="w-icon-button"
                >
                  <span className="text-xl">×</span>
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-8 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8 sm:py-7">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-[0.18em]">Choose your size</h3>
                  <span className="text-[10px] text-[#8A8177]">The perfect fit</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {props.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={v.size === s}
                      onClick={() => go({ size: v.size === s ? "" : s })}
                      className={"min-w-12 " + chip(v.size === s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-4">
                  <h3 className="text-xs font-black uppercase tracking-[0.18em]">Pick your colour</h3>
                  <p className="mt-1 text-[11px] text-[#8A8177]">Find the shade that feels right.</p>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-4">
                  {props.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={v.color === c}
                      onClick={() => go({ color: v.color === c ? "" : c })}
                      className="flex w-14 flex-col items-center gap-2 text-[10px] font-semibold text-[#6A655E] transition-colors hover:text-[#A52B32]"
                    >
                      <span
                        style={{ backgroundColor: HEX[c] || "#c9c9c9" }}
                        className={"h-9 w-9 rounded-full border border-[#BDB4A7] transition-all duration-200 hover:scale-110 " + (v.color === c ? "ring-2 ring-[#A52B32] ring-offset-2" : "")}
                      />
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-4">
                  <h3 className="text-xs font-black uppercase tracking-[0.18em]">Your price range</h3>
                  <p className="mt-1 text-[11px] text-[#8A8177]">Great style, at your comfort.</p>
                </div>
                <div className="flex flex-col gap-2">
                  {props.prices.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={v.price === value}
                      onClick={() => go({ price: v.price === value ? "" : value })}
                      className={"text-left " + chip(v.price === value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-4 text-xs font-black uppercase tracking-[0.18em]">Availability & offers</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    aria-pressed={v.stock}
                    onClick={() => go({ stock: !v.stock })}
                    className={chip(v.stock)}
                  >
                    In stock
                  </button>
                  <button
                    type="button"
                    aria-pressed={v.sale}
                    onClick={() => go({ sale: !v.sale })}
                    className={chip(v.sale)}
                  >
                    On sale
                  </button>
                </div>
              </div>
            </div>

            <div className="border-t border-[var(--line)] bg-[var(--surface-elevated)] px-5 py-5 sm:px-8">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#6A655E]">
                  {count} active filters
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#A52B32]">
                  W-STYLE
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => go({ size: "", color: "", price: "", sale: false, stock: false })}
                  className="border border-[#171717] py-4 text-[10px] font-black uppercase tracking-widest transition-colors hover:border-[#A52B32] hover:text-[#A52B32]"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="bg-[#171717] py-4 text-[10px] font-black uppercase tracking-widest text-white transition-colors hover:bg-[#A52B32]"
                >
                  {pending ? "Updating..." : "View products"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

