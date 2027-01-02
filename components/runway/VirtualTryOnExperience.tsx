"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import type { Product, ProductVariant } from "@/types/store";
import { Runway2DPreview, type Runway2DItem } from "./Runway2DPreview";
import { colorPairingTip } from "./color-recommendation";
import { productSlots, replaceOutfitSelection } from "./outfit-slots";
import styles from "./VirtualTryOnExperience.module.css";

interface ProductListPayload {
  ok?: boolean;
  error?: string;
  products?: Product[];
}

interface ProductDetailPayload {
  ok?: boolean;
  error?: string;
  product?: Product & { variants: ProductVariant[] };
}

interface OutfitSelection {
  product: Product & { variants: ProductVariant[] };
  variant: ProductVariant;
}

const PRODUCT_PICKER_PAGE_SIZE = 40;

function safeColor(value: string) {
  return /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value) ? value : "#69645c";
}

function itemLabel(item: OutfitSelection) {
  return `${item.product.title} · ${item.variant.size} · ${item.variant.color}`;
}

function slotLabel(product: Product) {
  return productSlots(product).map((slot) => ({
    headwear: "Headwear",
    top: "Top",
    jacket: "Jacket",
    bottom: "Trousers",
    shoes: "Shoes",
    accessory: "Accessory",
  })[slot]).join(" + ");
}

function imageBackground(imageUrl?: string) {
  return imageUrl ? { backgroundImage: `url(${JSON.stringify(imageUrl)})` } : undefined;
}

export function VirtualTryOnExperience() {
  const [products, setProducts] = useState<Product[]>([]);
  const [productError, setProductError] = useState("");
  const [productsLoading, setProductsLoading] = useState(true);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [productMenuOpen, setProductMenuOpen] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [productLimit, setProductLimit] = useState(PRODUCT_PICKER_PAGE_SIZE);
  const [selectedProduct, setSelectedProduct] = useState<(Product & { variants: ProductVariant[] }) | null>(null);
  const [productDetailError, setProductDetailError] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [outfit, setOutfit] = useState<OutfitSelection[]>([]);
  const [status, setStatus] = useState("");
  const [actionError, setActionError] = useState("");
  const productPickerRef = useRef<HTMLDivElement>(null);
  const productTriggerRef = useRef<HTMLButtonElement>(null);
  const hasExplicitProductSelection = useRef(false);
  const { addItem } = useCart();

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/products?sort=featured", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json()) as ProductListPayload;
        if (!response.ok || payload.ok !== true || !Array.isArray(payload.products)) {
          throw new Error(payload.error || "The product catalog could not be loaded.");
        }
        setProducts(payload.products);
        setSelectedSlug((current) => current || payload.products?.[0]?.slug || "");
      })
      .catch((caught: unknown) => {
        if (caught instanceof Error && caught.name !== "AbortError") setProductError(caught.message);
      })
      .finally(() => setProductsLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedSlug) return;
    const controller = new AbortController();
    void fetch(`/api/products/${encodeURIComponent(selectedSlug)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = (await response.json()) as ProductDetailPayload;
        if (!response.ok || payload.ok !== true || !payload.product) {
          throw new Error(payload.error || "Product details could not be loaded.");
        }
        setSelectedProduct(payload.product);
        const initial = payload.product.variants.find((variant) => variant.stock_qty > 0) ?? payload.product.variants[0];
        setSelectedSize(initial?.size ?? "");
        setSelectedColor(initial?.color ?? "");
      })
      .catch((caught: unknown) => {
        if (caught instanceof Error && caught.name !== "AbortError") setProductDetailError(caught.message);
      });

    return () => controller.abort();
  }, [selectedSlug]);

  const variants = useMemo(() => selectedProduct?.variants ?? [], [selectedProduct]);
  const categoryProducts = useMemo(
    () => products.filter((product) => !categoryFilter || product.category_slug === categoryFilter),
    [categoryFilter, products]
  );
  const matchingProducts = useMemo(
    () => categoryProducts.filter((product) => product.title.toLowerCase().includes(productSearch.trim().toLowerCase())),
    [categoryProducts, productSearch]
  );
  const visibleProducts = matchingProducts.slice(0, productLimit);
  const selectedProductSummary = selectedProduct ?? products.find((product) => product.slug === selectedSlug) ?? null;
  const sizes = useMemo(
    () => [...new Set(variants.map((variant) => variant.size))],
    [variants]
  );
  const colors = useMemo(
    () => [...new Map(
      variants
        .filter((variant) => !selectedSize || variant.size === selectedSize)
        .map((variant) => [variant.color, variant])
    ).values()],
    [selectedSize, variants]
  );
  const selectedVariant = variants.find(
    (variant) => variant.size === selectedSize && variant.color === selectedColor
  ) ?? null;

  const candidate = useMemo(
    () => selectedProduct && selectedVariant
      ? { product: selectedProduct, variant: selectedVariant }
      : null,
    [selectedProduct, selectedVariant]
  );
  const previewSelections = useMemo(
    () => candidate ? replaceOutfitSelection(outfit, candidate) : outfit,
    [candidate, outfit]
  );
  const illustratedItems = useMemo<Runway2DItem[]>(() => {
    const items: Runway2DItem[] = previewSelections.map(({ product, variant }) => ({
      productId: product.id,
      title: product.title,
      slots: productSlots(product),
      slot: slotLabel(product),
      imageUrl: product.image_url,
      variantLabel: `${variant.size} · ${variant.color}`,
      stockLabel: variant.stock_qty > 0 ? `${variant.stock_qty} in stock` : "Out of stock",
      colorHex: safeColor(variant.color_hex),
    }));

    if (candidate || !selectedProductSummary) return items;

    const currentSlots = productSlots(selectedProductSummary);
    const retained = outfit.filter(
      (item) => !productSlots(item.product).some((slot) => currentSlots.includes(slot))
    );
    return [
      ...retained.map(({ product, variant }) => ({
        productId: product.id,
        title: product.title,
        slots: productSlots(product),
        slot: slotLabel(product),
        imageUrl: product.image_url,
        variantLabel: `${variant.size} · ${variant.color}`,
        stockLabel: variant.stock_qty > 0 ? `${variant.stock_qty} in stock` : "Out of stock",
        colorHex: safeColor(variant.color_hex),
      })),
      {
        productId: selectedProductSummary.id,
        title: selectedProductSummary.title,
        slots: currentSlots,
        slot: slotLabel(selectedProductSummary),
        imageUrl: selectedProductSummary.image_url,
        variantLabel: productDetailError ? "Variant details unavailable" : "Choose size and color",
        stockLabel: productDetailError ? "Not available to purchase yet" : "Loading product details",
      },
    ];
  }, [candidate, outfit, previewSelections, productDetailError, selectedProductSummary]);
  const styleTip = colorPairingTip(previewSelections.map(({ variant }) => ({
    color: variant.color,
    colorHex: variant.color_hex,
  })));

  useEffect(() => {
    if (!productMenuOpen) return;
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !productPickerRef.current?.contains(event.target)) {
        setProductMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [productMenuOpen]);

  function chooseSize(size: string) {
    setSelectedSize(size);
    const matching = variants.filter((variant) => variant.size === size);
    const currentColor = matching.find((variant) => variant.color === selectedColor);
    if (!currentColor || currentColor.stock_qty <= 0) {
      setSelectedColor((matching.find((variant) => variant.stock_qty > 0) ?? matching[0])?.color ?? "");
    }
  }

  function chooseProduct(slug: string) {
    if (slug === selectedSlug) {
      hasExplicitProductSelection.current = true;
      setProductMenuOpen(false);
      return;
    }
    if (hasExplicitProductSelection.current && candidate && candidate.variant.stock_qty > 0) {
      setOutfit((current) => replaceOutfitSelection(current, candidate));
      setStatus(`${itemLabel(candidate)} kept in your outfit.`);
    }
    hasExplicitProductSelection.current = true;
    setSelectedProduct(null);
    setProductDetailError("");
    setSelectedSize("");
    setSelectedColor("");
    setSelectedSlug(slug);
    setProductSearch("");
    setProductLimit(PRODUCT_PICKER_PAGE_SIZE);
    setProductMenuOpen(false);
  }

  function closeProductMenu() {
    setProductMenuOpen(false);
    productTriggerRef.current?.focus();
  }

  function chooseCategory(category: string) {
    setCategoryFilter(category);
    setProductLimit(PRODUCT_PICKER_PAGE_SIZE);
    if (!category) return;
    const next = products.find((product) => product.category_slug === category);
    if (next && next.slug !== selectedSlug) chooseProduct(next.slug);
  }

  function saveSelection() {
    setActionError("");
    setStatus("");
    if (!candidate) {
      setActionError("Select an available product variant first.");
      return;
    }
    if (candidate.variant.stock_qty <= 0) {
      setActionError("This variant is out of stock and cannot be added to your outfit.");
      return;
    }
    hasExplicitProductSelection.current = true;
    setOutfit((current) => {
      return replaceOutfitSelection(current, candidate);
    });
    setStatus(`${itemLabel(candidate)} added to the try-on selection.`);
  }

  function addItemsToCart(cartItems: OutfitSelection[]) {
    setActionError("");
    setStatus("");
    if (cartItems.length === 0) {
      setActionError("Choose at least one in-stock variant before adding it to your bag.");
      return;
    }
    const outOfStock = cartItems.find((item) => item.variant.stock_qty <= 0);
    if (outOfStock) {
      setActionError(`${itemLabel(outOfStock)} is out of stock.`);
      return;
    }

    for (const item of cartItems) {
      addItem({
        variant_id: item.variant.id,
        product_id: item.product.id,
        slug: item.product.slug,
        title: item.product.title,
        sku: item.variant.sku,
        size: item.variant.size,
        color: item.variant.color,
        price_pkr: item.product.price_pkr,
        image_url: item.product.image_url,
        max_stock: item.variant.stock_qty,
      });
    }
    setStatus(`${cartItems.length} selected ${cartItems.length === 1 ? "item was" : "items were"} added to your store bag.`);
  }

  function addCandidateToCart() {
    addItemsToCart(candidate ? [candidate] : []);
  }

  function addOutfitToCart() {
    addItemsToCart(outfit);
  }

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>W-Style / animated styling studio</p>
          <h1>Build your runway look.</h1>
          <p className={styles.intro}>
            Pick products across categories and see every selected catalog photo arranged together. Choose size and color from real catalog variants.
          </p>
        </div>
      </header>

      <div className={styles.workspace}>
        <section className={styles.viewerCard} aria-label="Selected outfit preview">
          <header className={styles.viewerHeader}>
            <div>
              <p className={styles.eyebrow}>Selected outfit photos</p>
              <h2>{illustratedItems.length ? `${illustratedItems.length} ${illustratedItems.length === 1 ? "item" : "items"} selected` : "Choose products"}</h2>
            </div>
            <span className={styles.viewerMeta}>W-Style · Runway</span>
          </header>
          <div className={styles.viewerStage}>
            <Runway2DPreview
              items={illustratedItems}
              label={illustratedItems.map((item) => item.title).join(", ") || "Selected outfit"}
            />
          </div>
          <div className={styles.assetNotice}>
            <span aria-hidden="true">i</span>
            <span>
              <strong>Selected catalog photos:</strong>{" "}
              Photos from different categories are arranged together. They are not fitted, composited, or altered to imply a try-on. A product with unavailable variant details stays visible as a photo only and cannot be purchased until its catalog data loads.
            </span>
          </div>
          <aside className={styles.styleRecommendation} aria-label="Manual color pairing tip">
            <span className={styles.styleRecommendationIcon} aria-hidden="true">✦</span>
            <div>
              <strong>Manual color guide</strong>
              <p>{styleTip}</p>
            </div>
          </aside>
        </section>

        <section className={styles.selectionCard} aria-labelledby="try-on-selection-heading">
          <div className={styles.selectionHeader}>
            <div>
              <p className={styles.eyebrow}>Build your look</p>
              <h2 id="try-on-selection-heading">Outfit builder</h2>
            </div>
          </div>

          <label className={styles.field}>
            Choose a clothing category
            <select
              value={categoryFilter}
              onChange={(event) => chooseCategory(event.target.value)}
              disabled={productsLoading || products.length === 0}
            >
              <option value="">All categories</option>
              {[...new Set(products.map((product) => product.category_slug).filter((category): category is string => Boolean(category)))].map((category) => (
                <option key={category} value={category}>{products.find((product) => product.category_slug === category)?.category_name ?? category}</option>
              ))}
            </select>
          </label>

          <div className={styles.field}>
            <span id="runway-product-label">Choose a product</span>
            <div
              className={styles.productPicker}
              ref={productPickerRef}
              onKeyDown={(event) => {
                if (event.key === "Escape" && productMenuOpen) {
                  event.stopPropagation();
                  closeProductMenu();
                }
              }}
            >
              <button
                type="button"
                ref={productTriggerRef}
                className={styles.productPickerTrigger}
                aria-labelledby="runway-product-label"
                aria-haspopup="true"
                aria-expanded={productMenuOpen}
                aria-controls="runway-product-options"
                disabled={productsLoading || products.length === 0}
                onClick={() => setProductMenuOpen((open) => !open)}
              >
                {selectedProductSummary?.image_url ? (
                  <span
                    className={styles.productPickerThumb}
                    role="img"
                    aria-label={`${selectedProductSummary.title} product photo`}
                    style={imageBackground(selectedProductSummary.image_url)}
                  />
                ) : (
                  <span className={styles.productPickerThumb} aria-hidden="true">✦</span>
                )}
                <span className={styles.productPickerText}>
                  <strong>{selectedProductSummary?.title ?? (productsLoading ? "Loading products…" : "Choose a product")}</strong>
                  <small>{selectedProductSummary?.category_name ?? "Browse catalog photos"}</small>
                </span>
                <span className={styles.productPickerChevron} aria-hidden="true">⌄</span>
              </button>
              {productMenuOpen && (
                <div className={styles.productPickerMenu} id="runway-product-options">
                  <input
                    type="search"
                    className={styles.productSearch}
                    aria-label="Search products"
                    placeholder="Search shirts, trousers, shoes…"
                    value={productSearch}
                    onChange={(event) => {
                      setProductSearch(event.target.value);
                      setProductLimit(PRODUCT_PICKER_PAGE_SIZE);
                    }}
                  />
                  <p className={styles.productPickerCount}>
                    Showing {visibleProducts.length} of {matchingProducts.length} products
                  </p>
                  <div className={styles.productPickerOptions} role="group" aria-label="Products">
                    {matchingProducts.length === 0 ? (
                      <p className={styles.productPickerEmpty}>No products match this search.</p>
                    ) : visibleProducts.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        className={styles.productPickerOption}
                        aria-pressed={selectedSlug === product.slug}
                        onClick={() => chooseProduct(product.slug)}
                      >
                        <span
                          className={styles.productPickerThumb}
                          role={product.image_url ? "img" : undefined}
                          aria-label={product.image_url ? `${product.title} product photo` : undefined}
                          style={imageBackground(product.image_url)}
                        >
                          {!product.image_url && "Photo unavailable"}
                        </span>
                        <span className={styles.productPickerText}>
                          <strong>{product.title}</strong>
                          <small>{product.category_name ?? "W-Style product"} · PKR {product.price_pkr.toLocaleString("en-PK")}</small>
                        </span>
                        {selectedSlug === product.slug && <span className={styles.productPickerSelected} aria-hidden="true">✓</span>}
                      </button>
                    ))}
                    {visibleProducts.length < matchingProducts.length && (
                      <button
                        type="button"
                        className={styles.productPickerMore}
                        onClick={() => setProductLimit((current) => current + PRODUCT_PICKER_PAGE_SIZE)}
                      >
                        Show {Math.min(PRODUCT_PICKER_PAGE_SIZE, matchingProducts.length - visibleProducts.length)} more products
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {selectedProduct && (
            <>
              <div className={styles.field}>
                <span>Size</span>
                <div className={styles.sizeChoices} role="group" aria-label="Product size">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={styles.sizeOption}
                      aria-pressed={selectedSize === size}
                      aria-label={`${size}${variants.some((variant) => variant.size === size && variant.stock_qty > 0) ? "" : ", out of stock"}`}
                      title={variants.some((variant) => variant.size === size && variant.stock_qty > 0) ? size : `${size} · out of stock`}
                      onClick={() => chooseSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                <small className={styles.status}>Sizes come from the product&apos;s catalog variants.</small>
              </div>

              <div className={styles.field}>
                <span>Color</span>
                <div className={styles.colorChoices} role="group" aria-label="Product color">
                  {colors.map((variant) => (
                    <button
                      key={variant.color}
                      type="button"
                      className={styles.colorOption}
                      style={{ backgroundColor: safeColor(variant.color_hex) }}
                      aria-label={variant.color}
                      aria-pressed={selectedColor === variant.color}
                      title={`${variant.color}${variant.stock_qty <= 0 ? ", out of stock" : ""}`}
                      onClick={() => setSelectedColor(variant.color)}
                    />
                  ))}
                </div>
                <small className={styles.status}>{selectedColor || "No color available"}</small>
              </div>

              <div className={styles.productSummary}>
                <div className={styles.productImage} role="img" aria-label={selectedProduct.title} style={imageBackground(selectedProduct.image_url)} />
                <div>
                  <h3>{selectedProduct.title}</h3>
                  <p>{selectedVariant ? `${selectedVariant.color} · ${selectedVariant.size} · SKU ${selectedVariant.sku}` : "Choose an available variant"}</p>
                  <strong>PKR {selectedProduct.price_pkr.toLocaleString("en-PK")}</strong>
                </div>
              </div>
              <p className={styles.stockStatus} data-available={Boolean(selectedVariant && selectedVariant.stock_qty > 0)}>
                {selectedVariant ? selectedVariant.stock_qty > 0 ? `${selectedVariant.stock_qty} in stock` : "Out of stock" : "No matching variant"}
              </p>
              <div className={styles.selectionActions}>
                <button type="button" className="btn-secondary" disabled={!selectedVariant || selectedVariant.stock_qty <= 0} onClick={saveSelection}>
                  Add to try-on
                </button>
                <button type="button" className="btn-primary inline-flex items-center justify-center gap-2" disabled={!selectedVariant || selectedVariant.stock_qty <= 0} onClick={addCandidateToCart}>
                  <ShoppingBag size={15} aria-hidden="true" /> Add to bag
                </button>
              </div>
            </>
          )}

          <div className={styles.outfitList}>
            <div className={styles.outfitTitle}><span>Your outfit pieces</span><span>{outfit.length}</span></div>
            {outfit.length === 0 ? (
              <p className={styles.status}>Choose shirts, trousers, jackets, shoes, caps, or accessories to compose your look.</p>
            ) : outfit.map((item) => (
              <div className={styles.outfitItem} key={item.product.id}>
                <span><strong>{productSlots(item.product).map((slot) => ({
                  headwear: "Headwear",
                  top: "Top",
                  bottom: "Trousers",
                  jacket: "Jacket",
                  shoes: "Shoes",
                  accessory: "Accessory",
                })[slot]).join(" + ")}</strong> · {itemLabel(item)}</span>
                <button type="button" onClick={() => setOutfit((current) => current.filter((entry) => entry.product.id !== item.product.id))} aria-label={`Remove ${item.product.title} from try-on`}>Remove</button>
              </div>
            ))}
            {outfit.length > 0 && (
              <button type="button" className="btn-primary min-h-11 inline-flex items-center justify-center gap-2" onClick={addOutfitToCart}>
                <ShoppingBag size={15} aria-hidden="true" /> Add selected items to bag
              </button>
            )}
          </div>
          {productError && <p className={styles.error} role="alert">{productError}</p>}
          {productDetailError && <p className={styles.error} role="alert">{productDetailError}</p>}
          {actionError && <p className={styles.error} role="alert">{actionError}</p>}
          <p className={styles.status} role="status" aria-live="polite">{status}</p>
        </section>
      </div>
    </main>
  );
}
