
"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import type { Product, ProductImage, ProductVariant } from "@/types/store";
import { ProductGallery } from "@/components/ProductGallery";
import { VariantSelector } from "@/components/VariantSelector";
import { ProductAccordion } from "@/components/ProductAccordion";
import { SizeGuideModal } from "@/components/SizeGuideModal";
import { SavedProductButton } from "@/components/SavedProductButton";
import { useCart } from "@/components/CartProvider";
import { ProductReviews } from "@/components/ProductReviews";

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

  const [selectedVariant, setSelectedVariant] =
    useState<ProductVariant | null>(
      () =>
        variants.find((variant) => variant.stock_qty > 0) ??
        variants[0] ??
        null
    );

  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const { addItem } = useCart();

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

  const handleSelectionChange = useCallback(
    (variant: ProductVariant | null, quantity: number) => {
      setSelectedVariant(variant);
      setSelectedQuantity(quantity);
    },
    []
  );

  const handleStickyAdd = () => {
    if (
      !selectedVariant ||
      selectedVariant.stock_qty <= 0 ||
      selectedQuantity > selectedVariant.stock_qty
    ) {
      return;
    }

    addItem(
      {
        variant_id: selectedVariant.id,
        product_id: product.id,
        slug: product.slug,
        title: product.title,
        sku: selectedVariant.sku,
        size: selectedVariant.size,
        color: selectedVariant.color,
        price_pkr: product.price_pkr,
        image_url: selectedImageUrl || product.image_url,
        max_stock: selectedVariant.stock_qty,
      },
      selectedQuantity
    );
  };

  const isAvailable = Boolean(
    selectedVariant && selectedVariant.stock_qty > 0
  );

  return (
    <main className="container-store min-w-0 py-6 pb-28 sm:py-10 sm:pb-28 lg:pb-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex min-w-0 flex-wrap items-center gap-2 text-[11px] tracking-wide text-[var(--muted)]"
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
      <div className="grid min-w-0 items-start gap-7 sm:gap-9 lg:grid-cols-12 lg:gap-12 xl:gap-16">
        {/* Product Gallery */}
        <div className="min-w-0 lg:col-span-7">
          <ProductGallery
            images={images}
            fallbackUrl={product.image_url}
            title={product.title}
            onImageChange={setSelectedImageUrl}
          />
        </div>

        {/* Product Information */}
        <div className="min-w-0 lg:col-span-5">
          <div className="min-w-0 lg:sticky lg:top-24">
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

              <div className="flex items-start justify-between gap-3">
                <h1 className="min-w-0 text-[26px] font-bold leading-[1.12] tracking-[-0.04em] text-[var(--ink)] sm:text-3xl xl:text-[38px]">
                  {product.title}
                </h1>
                <SavedProductButton
                  product={{
                    slug: product.slug,
                    title: product.title,
                    image_url: product.image_url,
                    price_pkr: product.price_pkr,
                  }}
                  className="shrink-0"
                />
              </div>

              {product.subtitle && (
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  {product.subtitle}
                </p>
              )}

              {/* Price */}
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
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
                onSelectionChange={handleSelectionChange}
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

      <ProductReviews productSlug={product.slug} />

      {/* Mobile Sticky Add to Bag */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[var(--surface-elevated)]/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex w-full max-w-lg items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">
              {selectedVariant
                ? `${selectedVariant.color} / ${selectedVariant.size}`
                : "Select a variant"}
            </p>

            <p className="mt-1 truncate text-sm font-bold text-[var(--ink)]">
              {formatPrice(product.price_pkr * selectedQuantity)}
            </p>
          </div>

          <button
            type="button"
            onClick={handleStickyAdd}
            disabled={!isAvailable}
            className="btn-primary min-h-12 flex-1 px-4 text-[11px] font-semibold uppercase tracking-[0.1em] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isAvailable ? "Add to Bag" : "Sold Out"}
          </button>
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
