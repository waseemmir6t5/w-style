"use client";

import { useMemo, useState } from "react";
import { useCart } from "./CartProvider";
import type { Product, ProductVariant } from "@/types/store";

export function VariantSelector({
  product,
  variants,
}: {
  product: Product;
  variants: ProductVariant[];
}) {
  const { addItem } = useCart();

  const colors = useMemo(() => {
    const map = new Map<string, { color: string; hex: string }>();
    for (const v of variants) {
      if (!map.has(v.color)) map.set(v.color, { color: v.color, hex: v.color_hex });
    }
    return Array.from(map.values());
  }, [variants]);

  const [selectedColor, setSelectedColor] = useState<string>(colors[0]?.color || "");
  const sizesForColor = useMemo(
    () => variants.filter((v) => v.color === selectedColor),
    [variants, selectedColor]
  );

  const [selectedSize, setSelectedSize] = useState<string>(sizesForColor[0]?.size || "");

  const activeVariant =
    variants.find((v) => v.color === selectedColor && v.size === selectedSize) ||
    sizesForColor[0] ||
    variants[0];

  const inStock = (activeVariant?.stock_qty ?? 0) > 0;

  function handleAdd() {
    if (!activeVariant || !inStock) return;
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
        image_url: product.image_url,
        max_stock: activeVariant.stock_qty,
      },
      1
    );
  }

  return (
    <div className="space-y-5">
      {colors.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5b6168]">
            Color: <span className="text-[#111315]">{selectedColor}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c.color}
                type="button"
                onClick={() => {
                  setSelectedColor(c.color);
                  const firstSize = variants.find((v) => v.color === c.color)?.size || "";
                  setSelectedSize(firstSize);
                }}
                className={`px-3 py-1.5 text-xs border flex items-center gap-2 ${
                  c.color === selectedColor ? "border-[#111315] font-semibold" : "border-[#e5e5e0]"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-black/20"
                  style={{ backgroundColor: c.hex }}
                />
                {c.color}
              </button>
            ))}
          </div>
        </div>
      )}

      {sizesForColor.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5b6168]">Size</p>
          <div className="flex flex-wrap gap-2">
            {sizesForColor.map((v) => {
              const disabled = v.stock_qty <= 0;
              const active = v.size === activeVariant?.size;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedSize(v.size)}
                  className={`min-w-[52px] px-3 py-2 text-xs border ${
                    active ? "bg-[#111315] text-white border-[#111315]" : "border-[#e5e5e0]"
                  } ${disabled ? "opacity-40 line-through cursor-not-allowed" : ""}`}
                >
                  {v.size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="text-xs text-[#5b6168]">
        {activeVariant ? (
          <span>
            SKU: <strong className="text-[#111315]">{activeVariant.sku}</strong> ·{" "}
            {inStock ? `${activeVariant.stock_qty} in stock` : "Sold out"}
          </span>
        ) : (
          <span>Variant unavailable</span>
        )}
      </div>

      <button type="button" onClick={handleAdd} disabled={!inStock} className="btn-primary w-full">
        {inStock ? `Add to Bag — PKR ${product.price_pkr.toLocaleString()}` : "Sold Out"}
      </button>
    </div>
  );
}