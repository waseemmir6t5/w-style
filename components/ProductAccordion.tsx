
"use client";

import { useId, useState } from "react";
import Link from "next/link";
import type { Product } from "@/types/store";

export function ProductAccordion({ product }: { product: Product }) {
  const sectionId = useId();

  const items = [
    {
      title: "Product Details",
      body: product.description,
    },
    {
      title: "Fabric & Material",
      body: product.fabric_info,
    },
    {
      title: "Care Instructions",
      body: product.care_info,
    },
    {
      title: "Payment",
      body: "Cash on Delivery is available across Pakistan.",
    },
  ].filter((item) => Boolean(item.body));

  const [openItem, setOpenItem] = useState<string | null>(
    items[0]?.title ?? null
  );

  return (
    <section
      className="border-y border-[var(--line)]"
      aria-label="Product information"
    >
      <div className="border-b border-[var(--line)] py-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
          Product Information
        </p>
        <h2 className="mt-2 text-sm font-semibold tracking-wide text-[var(--ink)]">
          Everything you need to know
        </h2>
      </div>

      <div>
        {items.map((item, index) => {
          const isOpen = openItem === item.title;
          const triggerId = `${sectionId}-trigger-${index}`;
          const panelId = `${sectionId}-panel-${index}`;

          return (
            <div
              key={item.title}
              className="border-b border-[var(--line)] last:border-b-0"
            >
              <h3>
                <button
                  id={triggerId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() =>
                    setOpenItem(isOpen ? null : item.title)
                  }
                  className="flex min-h-[60px] w-full items-center justify-between gap-4 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
                >
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink)] transition-colors hover:text-[var(--muted)]">
                    {item.title}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--line)] text-lg font-light text-[var(--ink)] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  >
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
              </h3>

              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                hidden={!isOpen}
                className="pb-5 pr-6 sm:pr-10"
              >
                <p className="max-w-2xl whitespace-pre-line text-sm leading-7 text-[var(--muted)]">
                  {item.body}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div>
          <p className="text-xs font-semibold text-[var(--ink)]">
            Need more information?
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)]">
            Read our delivery and return policies.
          </p>
        </div>

        <Link
          href="/policies"
          className="inline-flex w-fit items-center gap-2 text-xs font-semibold text-[var(--ink)] underline underline-offset-4 transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          View Policies
          <span aria-hidden="true">→</span>
        </Link>AnnouncementBar.tsx
      </div>
    </section>
  );
}
