
"use client";

import { useEffect, useMemo, useState } from "react";
import { useCart } from "./CartProvider";
import type { Product, ProductVariant } from "@/types/store";

interface VariantSelectorProps {
  product: Product;
  variants: ProductVariant[];
  selectedImageUrl?: string;
  onSelectionChange?: (
    variant: ProductVariant | null,
    quantity: number
  ) => void;
}

export function VariantSelector({
  product,
  variants,
  selectedImageUrl,
  onSelectionChange,
}: VariantSelectorProps) {
  const { addItem } = useCart();

  const colors = useMemo(() => {
    const map = new Map<string, { color: string; hex: string }>();

    for (const variant of variants) {
      if (!map.has(variant.color)) {
        map.set(variant.color, {
          color: variant.color,
          hex: variant.color_hex,
        });
      }
    }

    return Array.from(map.values());
  }, [variants]);

  const initialVariant =
    variants.find((variant) => variant.stock_qty > 0) ?? variants[0];

  const [selectedColor, setSelectedColor] = useState(
    () => initialVariant?.color ?? ""
  );

  const [selectedSize, setSelectedSize] = useState(
    () => initialVariant?.size ?? ""
  );

  const [quantity, setQuantity] = useState(1);

  const sizesForColor = useMemo(
    () => variants.filter((variant) => variant.color === selectedColor),
    [variants, selectedColor]
  );

  const activeVariant =
    variants.find(
      (variant) =>
        variant.color === selectedColor &&
        variant.size === selectedSize
    ) ?? null;

  const stock = activeVariant?.stock_qty ?? 0;
  const inStock = Boolean(activeVariant && stock > 0);

  const formatPrice = (price: number) =>
    `PKR ${price.toLocaleString("en-PK")}`;

  useEffect(() => {
    onSelectionChange?.(activeVariant, quantity);
  }, [activeVariant, quantity, onSelectionChange]);

  function handleColorChange(color: string) {
    const colorVariants = variants.filter(
      (variant) => variant.color === color
    );

    const nextVariant =
      colorVariants.find((variant) => variant.stock_qty > 0) ??
      colorVariants[0];

    setSelectedColor(color);
    setSelectedSize(nextVariant?.size ?? "");
    setQuantity(1);
  }

  function handleSizeChange(size: string) {
    setSelectedSize(size);
    setQuantity(1);
  }

  function handleAdd() {
    if (!activeVariant || !inStock || quantity > stock) return;

    addItem(
      {
        variant_id: activeVariant.id,
        product_id: product.id,
        slug: product.slug,
        title: product.title,
        sku: activeVariant.sku,
        size: activeVariant.size,
        color: activeVariant.color,
        price_pkr: product.price_pkr,
        image_url: selectedImageUrl || product.image_url,
        max_stock: stock,
      },
      quantity
    );
  }

  return (
    <div className="min-w-0 space-y-6 sm:space-y-7">
      {/* Color Selection */}
      {colors.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
              Color
            </p>

            <span className="text-xs font-medium text-[var(--muted)]">
              {selectedColor || "Select a color"}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5 sm:gap-3">
            {colors.map((color) => {
              const active = color.color === selectedColor;

              return (
                <button
                  key={color.color}
                  type="button"
                  onClick={() => handleColorChange(color.color)}
                  aria-label={`Select ${color.color} color`}
                  aria-pressed={active}
                  className={`group flex min-h-11 items-center gap-2.5 border px-3 py-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    active
                      ? "border-[var(--ink)] bg-[var(--surface-soft)]"
                      : "border-[var(--line)] hover:border-[var(--ink)]"
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full border border-black/15 transition-all ${
                      active ? "ring-2 ring-[var(--ink)] ring-offset-2" : ""
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />

                  <span className="text-xs font-medium text-[var(--ink)]">
                    {color.color}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Size Selection */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
            Select Size
          </p>

          <span className="text-xs text-[var(--muted)]">
            {selectedSize ? `Selected: ${selectedSize}` : "Choose a size"}
          </span>
        </div>

        {sizesForColor.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {sizesForColor.map((variant) => {
              const disabled = variant.stock_qty <= 0;
              const active = variant.size === selectedSize;

              return (
                <button
                  key={variant.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSizeChange(variant.size)}
                  aria-pressed={active}
                  aria-label={`${variant.size}${disabled ? ", out of stock" : ""}`}
                  className={`flex min-h-12 min-w-[56px] items-center justify-center border px-4 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    active
                      ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                      : "border-[var(--line)] text-[var(--ink)] hover:border-[var(--ink)]"
                  } ${
                    disabled
                      ? "cursor-not-allowed opacity-35 line-through"
                      : ""
                  }`}
                >
                  {variant.size}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-[var(--muted)]">
            No sizes available for this color.
          </p>
        )}
      </section>

      {/* Variant Availability */}
      <div
        className="flex min-h-6 flex-wrap items-center justify-between gap-2 border-y border-[var(--line)] py-3 text-xs"
        aria-live="polite"
      >
        {activeVariant ? (
          <>
            <span className="text-[var(--muted)]">
              SKU:{" "}
              <span className="font-medium text-[var(--ink)]">
                {activeVariant.sku}
              </span>
            </span>

            <span
              className={
                inStock
                  ? "font-semibold text-[var(--success)]"
                  : "font-semibold text-[var(--muted)]"
              }
            >
              {inStock ? "In Stock" : "Sold Out"}
            </span>
          </>
        ) : (
          <span className="text-[var(--muted)]">
            Please select an available variant.
          </span>
        )}
      </div>

      {/* Quantity */}
      <section className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
          Quantity
        </p>

        <div className="flex h-12 w-36 max-w-full items-center justify-between border border-[var(--line)]">
          <button
            type="button"
            onClick={() =>
              setQuantity((current) => Math.max(1, current - 1))
            }
            disabled={quantity <= 1 || !inStock}
            aria-label="Decrease quantity"
            className="flex h-full w-11 items-center justify-center text-lg text-[var(--ink)] transition-colors hover:bg-[var(--surface-soft)] disabled:cursor-not-allowed disabled:opacity-30"
          >
            -
          </button>

          <output
            className="text-sm font-semibold tabular-nums text-[var(--ink)]"
            aria-label={`Quantity ${quantity}`}
          >
            {quantity}
          </output>

          <button
            type="button"
            onClick={() =>
              setQuantity((current) => Math.min(stock, current + 1))
            }
            disabled={!inStock || quantity >= stock}
            aria-label="Increase quantity"
            className="flex h-full w-11 items-center justify-center text-lg text-[var(--ink)] transition-colors hover:bg-[var(--surface-soft)] disabled:cursor-not-allowed disabled:opacity-30"
          >
            +
          </button>
        </div>
      </section>

      {/* Desktop Add to Bag */}
      <button
        type="button"
        onClick={handleAdd}
        disabled={!inStock || !activeVariant}
        className="btn-primary flex min-h-14 w-full items-center justify-center px-4 sm:px-5 text-sm font-semibold uppercase tracking-[0.12em] transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-45"
      >
        {inStock
          ? `Add to Bag - ${formatPrice(product.price_pkr * quantity)}`
          : "Sold Out"}
      </button>

      <p className="text-center text-[11px] tracking-wide text-[var(--muted)]">
        Secure Shopping · Cash on Delivery Available
      </p>
    </div>
  );
}
