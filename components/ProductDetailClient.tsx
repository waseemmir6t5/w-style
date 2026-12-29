"use client";

import { useState } from "react";
import Link from "next/link";
import type { Product, ProductImage, ProductVariant } from "@/types/store";
import { ProductGallery } from "@/components/ProductGallery";
import { VariantSelector } from "@/components/VariantSelector";
import { ProductAccordion } from "@/components/ProductAccordion";
import { SizeGuideModal } from "@/components/SizeGuideModal";

interface ProductDetailClientProps {
  product: Product;
  images: ProductImage[];
  variants: ProductVariant[];
}

export function ProductDetailClient({ product, images, variants }: ProductDetailClientProps) {
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  return (
    <div className="container-store py-10">
      <nav className="mb-6 text-xs text-[#5b6168]">
        <Link href="/">Home</Link>
        {product.category_slug && (
          <>
            {" / "}
            <Link href={`/collections/${product.category_slug}`}>
              {product.category_name || product.category_slug}
            </Link>
          </>
        )}
        {" / "}
        <span className="text-[#111315]">{product.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ProductGallery images={images} fallbackUrl={product.image_url} title={product.title} />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div>
            <h1 className="text-2xl font-semibold text-[#111315]">{product.title}</h1>
            {product.subtitle && <p className="mt-1 text-sm text-[#5b6168]">{product.subtitle}</p>}
            <p className="mt-3 text-xl font-medium">PKR {product.price_pkr.toLocaleString("en-PK")}</p>
            <p className="mt-1 text-xs text-[#5b6168]">Cash on Delivery available</p>
          </div>

          <p className="text-sm leading-relaxed text-[#3f444a]">{product.description}</p>

          <button type="button" onClick={() => setSizeGuideOpen(true)} className="text-xs underline">
            Size Guide
          </button>

          <VariantSelector product={product} variants={variants} />

          <Link href="/checkout" className="block border border-[#111315] py-2.5 text-center text-sm font-medium">
            Proceed to Checkout
          </Link>

          <ProductAccordion product={product} />
        </div>
      </div>

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </div>
  );
}
