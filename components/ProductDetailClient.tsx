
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

export function ProductDetailClient({
  product,
  images,
  variants,
}: ProductDetailClientProps) {
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [selectedImageUrl, setSelectedImageUrl] = useState(
    () => images[0]?.url || product.image_url
  );

  const hasDiscount =
    product.compare_at_pkr !== null &&
    product.compare_at_pkr > product.price_pkr;

  const discountPercentage = hasDiscount
    ? Math.round(
        ((product.compare_at_pkr! - product.price_pkr) /
          product.compare_at_pkr!) *
          100
      )
    : 0;

  const formatPrice = (price: number) =>
    `PKR ${price.toLocaleString("en-PK")}`;

  return (
    <main className="container-store py-7 sm:py-10">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-7 flex flex-wrap items-center gap-2 text-[11px] tracking-wide text-[var(--muted)]"
      >
        <Link href="/" className="transition-colors hover:text-[var(--ink)]">
          Home
        </Link>

        <span aria-hidden="true">/</span>

        {product.category_slug && (
          <>
            <Link
              href={`/collections/${product.category_slug}`}
              className="transition-colors hover:text-[var(--ink)]"
            >
              {product.category_name || product.category_slug}
            </Link>

            <span aria-hidden="true">/</span>
          </>
        )}

        <span className="max-w-[220px] truncate font-medium text-[var(--ink)]">
          {product.title}
        </span>
      </nav>

      {/* Product Layout */}
      <div className="grid items-start gap-9 lg:grid-cols-12 lg:gap-12 xl:gap-16">
        {/* Product Gallery */}
        <div className="lg:col-span-7">
          <ProductGallery
            images={images}
            fallbackUrl={product.image_url}
            title={product.title}
            onImageChange={setSelectedImageUrl}
          />
        </div>

        {/* Product Information */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            {/* Product Heading */}
            <div className="border-b border-[var(--line)] pb-6">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {product.badge && (
                  <span className="bg-[var(--surface-soft)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--ink)]">
                    {product.badge}
                  </span>
                )}

                {product.is_featured && (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--muted)]">
                    Featured
                  </span>
                )}
              </div>

              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                W-STYLE / MODERN MENSWEAR
              </p>

              <h1 className="text-2xl font-bold leading-tight tracking-[-0.035em] text-[var(--ink)] sm:text-3xl xl:text-[38px]">
                {product.title}
              </h1>

              {product.subtitle && (
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  {product.subtitle}
                </p>
              )}

              {/* Price */}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="text-xl font-bold tracking-tight text-[var(--ink)]">
                  {formatPrice(product.price_pkr)}
                </span>

                {hasDiscount && (
                  <>
                    <span className="text-sm text-[var(--muted)] line-through">
                      {formatPrice(product.compare_at_pkr!)}
                    </span>

                    <span className="bg-[var(--surface-soft)] px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--success)]">
                      Save {discountPercentage}%
                    </span>
                  </>
                )}
              </div>

              <p className="mt-3 text-xs text-[var(--muted)]">
                Cash on Delivery available across Pakistan.
              </p>
            </div>

            {/* Product Description */}
            {product.description && (
              <div className="border-b border-[var(--line)] py-5">
                <p className="text-sm leading-7 text-[var(--muted)]">
                  {product.description}
                </p>
              </div>
            )}

            {/* Size Guide */}
            <div className="flex items-center justify-between py-5">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
                Find your fit
              </span>

              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="text-xs font-medium text-[var(--ink)] underline underline-offset-4 transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Size Guide
              </button>
            </div>

            {/* Variant Selection and Cart */}
            <div className="border-b border-[var(--line)] pb-6">
              <VariantSelector
                product={product}
                variants={variants}
                selectedImageUrl={selectedImageUrl}
              />
            </div>

            {/* Shopping Benefits */}
            <div className="grid grid-cols-2 gap-3 border-b border-[var(--line)] py-5">
              <div className="flex items-start gap-2">
                <span className="text-sm text-[var(--ink)]" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    Cash on Delivery
                  </p>
                  <p className="mt-1 text-[10px] text-[var(--muted)]">
                    Pay when your order arrives
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <span className="text-sm text-[var(--ink)]" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    Nationwide Delivery
                  </p>
                  <p className="mt-1 text-[10px] text-[var(--muted)]">
                    Across Pakistan
                  </p>
                </div>
              </div>
            </div>

            {/* Product Information Accordion */}
            <div className="pt-5">
              <ProductAccordion product={product} />
            </div>
          </div>
        </div>
      </div>

      {/* Size Guide Modal */}
      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
      />
    </main>
  );
}
