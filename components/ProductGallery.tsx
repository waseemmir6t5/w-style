"use client";

import { useState } from "react";
import type { ProductImage } from "@/types/store";

export function ProductGallery({
  images,
  fallbackUrl,
  title,
}: {
  images: ProductImage[];
  fallbackUrl: string;
  title: string;
}) {
  const list = images.length > 0 ? images : [{ id: 0, product_id: 0, url: fallbackUrl, alt_text: title, sort_order: 0 }];
  const [activeIdx, setActiveIdx] = useState(0);
  const current = list[activeIdx] || list[0];

  return (
    <div className="space-y-3">
      <div className="aspect-[4/5] bg-[#f7f7f5] border border-[#e5e5e0] overflow-hidden">
        <img
          src={current.url}
          alt={current.alt_text || title}
          className="w-full h-full object-cover"
        />
      </div>
      {list.length > 1 && (
        <div className="grid grid-cols-4 gap-2">
          {list.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`aspect-[4/5] border overflow-hidden ${
                idx === activeIdx ? "border-[#111315]" : "border-[#e5e5e0]"
              }`}
            >
              <img src={img.url} alt={img.alt_text || title} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}