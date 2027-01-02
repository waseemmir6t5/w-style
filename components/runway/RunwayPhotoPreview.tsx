"use client";

import styles from "./VirtualTryOnExperience.module.css";

export interface RunwayPhotoItem {
  title: string;
  size: string;
  color: string;
  colorHex: string;
  imageUrl: string;
}

export function RunwayPhotoPreview({
  top,
  bottom,
  jacket,
  shoes,
  accessory,
  label,
}: {
  top?: RunwayPhotoItem;
  bottom?: RunwayPhotoItem;
  jacket?: RunwayPhotoItem;
  shoes?: RunwayPhotoItem;
  accessory?: RunwayPhotoItem;
  label: string;
}) {
  const productReferences = [
    { slot: "Top", item: top },
    { slot: "Trousers", item: bottom },
    { slot: "Jacket", item: jacket },
    { slot: "Shoes", item: shoes },
    { slot: "Accessory", item: accessory },
  ].filter((reference): reference is { slot: string; item: RunwayPhotoItem } =>
    Boolean(reference.item)
  );
  const selectedVariants = productReferences
    .map(({ item }) => `${item.title} · ${item.size} · ${item.color}`);
  const variantLabel = [...new Set(selectedVariants)].join("  /  ");

  return (
    <div className={styles.photoPreview}>
      <div className={styles.photoBadge}>STATIC PHOTO GUIDE · MALE MODEL</div>
      <svg
        className={styles.photoFigure}
        viewBox="0 0 853 1280"
        role="img"
        aria-label={`Unchanged male campaign photo for ${label}; selected products are not fitted to the model`}
        preserveAspectRatio="xMidYMid meet"
      >
        <image
          href="/images/photos/shalwar-kameez-6.jpg"
          x="0"
          y="0"
          width="853"
          height="1280"
          preserveAspectRatio="none"
        />
      </svg>
      {productReferences.length > 0 && (
        <div className={styles.photoProductCards}>
          {productReferences.map(({ slot, item }) => (
            <div className={styles.photoAccessory} key={`${slot}-${item.title}`}>
              <div
                className={styles.photoAccessoryImage}
                role="img"
                aria-label={`${item.title} catalog photo`}
                style={{ backgroundImage: `url(${JSON.stringify(item.imageUrl)})` }}
              />
              <span><strong>{slot} · product reference</strong>{item.title} · {item.size} · {item.color}</span>
            </div>
          ))}
        </div>
      )}
      <div className={styles.photoCaption}>
        <strong>{label}</strong>
        {variantLabel && <span>Selected variants: {variantLabel}</span>}
        <span>The campaign photo is unchanged; product photos are references beside it, not clothing fitted onto the person. The selected size and color do not change the model. Photo: Pixabay / Awaix_Mughal.</span>
      </div>
    </div>
  );
}
