"use client";

import type { OutfitSlot } from "./outfit-slots";
import styles from "./VirtualTryOnExperience.module.css";

export interface Runway2DItem {
  productId: number;
  title: string;
  slots: OutfitSlot[];
  slot: string;
  imageUrl: string;
  variantLabel: string;
  stockLabel: string;
  colorHex?: string;
}

export function Runway2DPreview({
  items,
  label,
}: {
  items: Runway2DItem[];
  label: string;
}) {
  const slotOrder: OutfitSlot[] = ["headwear", "top", "bottom", "jacket", "shoes", "accessory"];
  const arrangedItems = [...items].sort((first, second) => {
    const firstOrder = Math.min(...first.slots.map((slot) => slotOrder.indexOf(slot)));
    const secondOrder = Math.min(...second.slots.map((slot) => slotOrder.indexOf(slot)));
    return firstOrder - secondOrder;
  });

  return (
    <div className={styles.preview2d} aria-label={`Selected outfit photos: ${label}`}>
      <div className={styles.preview2dGlow} aria-hidden="true" />
      {arrangedItems.length === 0 ? (
        <div className={styles.outfitEmpty}>
          <span aria-hidden="true">✦</span>
          <strong>Your look starts here</strong>
          <p>Browse the catalog and choose a product to preview its photo here.</p>
        </div>
      ) : (
        <div
          className={styles.outfitStack}
          data-count={arrangedItems.length}
          aria-label="Selected catalog product photos"
        >
          {arrangedItems.map((item) => (
            <article
              className={styles.outfitPiece}
              key={item.productId}
              aria-label={`${item.slot}: ${item.title}, ${item.variantLabel}, ${item.stockLabel}`}
            >
              <div
                className={styles.outfitPieceImage}
                role={item.imageUrl ? "img" : undefined}
                aria-label={item.imageUrl ? `${item.title} product photo` : undefined}
                style={item.imageUrl ? { backgroundImage: `url(${JSON.stringify(item.imageUrl)})` } : undefined}
              >
                {!item.imageUrl && <span className={styles.imageUnavailable}>Photo unavailable</span>}
              </div>
              <div className={styles.outfitPieceDetails}>
                <span className={styles.outfitPieceSlot}>{item.slot}</span>
                <strong>{item.title}</strong>
                <span className={styles.outfitPieceVariant}>{item.variantLabel} · {item.stockLabel}</span>
              </div>
              {item.colorHex && (
                <span
                  className={styles.outfitColor}
                  style={{ backgroundColor: item.colorHex }}
                  aria-label="Selected color"
                />
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
