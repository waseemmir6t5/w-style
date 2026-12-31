
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ProductImage } from "@/types/store";

interface ProductGalleryProps {
  images: ProductImage[];
  fallbackUrl: string;
  title: string;
  onImageChange?: (url: string) => void;
}

export function ProductGallery({
  images,
  fallbackUrl,
  title,
  onImageChange,
}: ProductGalleryProps) {
  const list = useMemo(
    () =>
      images.length > 0
        ? images
        : [
          {
            id: 0,
            product_id: 0,
            url: fallbackUrl,
            alt_text: title,
            sort_order: 0,
          },
          ],
    [fallbackUrl, images, title]
  );

  const [activeIdx, setActiveIdx] = useState(0);

  const current = list[activeIdx] || list[0];
  const hasMultipleImages = list.length > 1;

  const selectImage = useCallback(
    (index: number) => {
      const safeIndex = Math.max(0, Math.min(index, list.length - 1));

      setActiveIdx(safeIndex);
      onImageChange?.(list[safeIndex].url);
    },
    [list, onImageChange]
  );

  const showPrevious = useCallback(() => {
    selectImage((activeIdx - 1 + list.length) % list.length);
  }, [activeIdx, list.length, selectImage]);

  const showNext = useCallback(() => {
    selectImage((activeIdx + 1) % list.length);
  }, [activeIdx, list.length, selectImage]);

  useEffect(() => {
    onImageChange?.(current.url);
  }, [current.url, onImageChange]);

  useEffect(() => {
    if (!hasMultipleImages) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      const target = event.target as HTMLElement | null;

      if (
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT"
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showPrevious();
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        showNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [hasMultipleImages, showNext, showPrevious]);

  return (
    <section
      className="w-full min-w-0 space-y-3 sm:space-y-4"
      aria-label="Product images"
    >
      {/* Main Product Image */}
      <div className="group relative aspect-[4/5] w-full min-w-0 overflow-hidden border border-[var(--line)] bg-[var(--surface-soft)]">
        <img
          key={current.url}
          src={current.url}
          alt={current.alt_text || title}
          width={800}
          height={1000}
          fetchPriority="high"
          decoding="async"
          draggable={false}
          className="h-full w-full select-none object-cover transition-transform duration-500 ease-out sm:duration-700 sm:group-hover:scale-[1.025]"
        />

        <div
          className="pointer-events-none absolute inset-0 border border-black/[0.04]"
          aria-hidden="true"
        />

        {/* Image Navigation */}
        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Previous product image"
              className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-[var(--line)] bg-[var(--surface-elevated)]/90 text-[var(--ink)] opacity-100 shadow-sm backdrop-blur-sm transition-all hover:bg-[var(--ink)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:left-4 sm:h-11 sm:w-11 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={showNext}
              aria-label="Next product image"
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-[var(--line)] bg-[var(--surface-elevated)]/90 text-[var(--ink)] opacity-100 shadow-sm backdrop-blur-sm transition-all hover:bg-[var(--ink)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:right-4 sm:h-11 sm:w-11 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>

            <div className="absolute bottom-3 right-3 bg-[var(--surface-elevated)]/90 px-3 py-1.5 text-[10px] font-semibold tabular-nums tracking-[0.16em] text-[var(--ink)] backdrop-blur-sm sm:bottom-4 sm:right-4">
              {String(activeIdx + 1).padStart(2, "0")} /{" "}
              {String(list.length).padStart(2, "0")}
            </div>
          </>
        )}
      </div>

      {/* Thumbnail Navigation */}
      {hasMultipleImages && (
        <div
          className="flex min-w-0 snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin]"
          aria-label="Choose product image"
        >
          {list.map((img, idx) => {
            const active = idx === activeIdx;

            return (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => selectImage(idx)}
                aria-label={`View product image ${idx + 1}`}
                aria-pressed={active}
                className={`group relative aspect-[4/5] w-[72px] shrink-0 snap-start sm:w-[88px] md:w-[96px] overflow-hidden border bg-[var(--surface-soft)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 sm:w-[92px] ${
                  active
                    ? "border-[var(--ink)]"
                    : "border-[var(--line)] hover:border-[var(--ink)]"
                }`}
              >
                <img
                  src={img.url}
                  alt={img.alt_text || `${title} image ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className={`h-full w-full select-none object-cover transition-all duration-300 group-hover:scale-105 ${
                    active
                      ? "opacity-100"
                      : "opacity-70 group-hover:opacity-100"
                  }`}
                />

                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[3px] bg-[var(--ink)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {hasMultipleImages && (
        <p className="sr-only" aria-live="polite">
          Image {activeIdx + 1} of {list.length}
        </p>
      )}
    </section>
  );
}
