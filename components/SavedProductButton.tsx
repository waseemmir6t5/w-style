"use client";

import { Heart } from "lucide-react";
import { useSavedItems, type SavedProduct } from "@/components/SavedItemsProvider";

export function SavedProductButton({
  product,
  className = "",
}: {
  product: SavedProduct;
  className?: string;
}) {
  const { products, toggleProduct, ready } = useSavedItems();
  const isSaved = products.some((item) => item.slug === product.slug);

  return (
    <button
      type="button"
      aria-label={isSaved ? `Remove ${product.title} from saved items` : `Save ${product.title}`}
      aria-pressed={isSaved}
      disabled={!ready}
      onClick={() => toggleProduct(product)}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center border border-[var(--line)] bg-[var(--surface-elevated)] text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-wait disabled:opacity-70 ${className}`}
    >
      <Heart
        aria-hidden="true"
        size={18}
        fill={isSaved ? "currentColor" : "none"}
      />
    </button>
  );
}
