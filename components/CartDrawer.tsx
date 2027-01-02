
"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "./CartProvider";
import { CloseIcon } from "./Icons";

const formatPKR = (amount: number) =>
  `PKR ${amount.toLocaleString("en-PK")}`;

export function CartDrawer() {
  const {
    items,
    isCartOpen,
    closeCart,
    updateQty,
    removeItem,
    subtotalPkr,
    shippingPkr,
    totalPkr,
    amountForFreeShipping,
    freeShippingEnabled,
    freeShippingThresholdPkr,
    shippingSettingsWarning,
  } = useCart();

  const remaining = amountForFreeShipping;

  const progress = !freeShippingEnabled
    ? 0
    : freeShippingThresholdPkr > 0
      ? Math.min(100, (subtotalPkr / freeShippingThresholdPkr) * 100)
      : 100;

  useEffect(() => {
    if (!isCartOpen) return;

    const previousOverflow = document.body.style.overflow;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end"
      role="presentation"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close shopping bag"
        onClick={closeCart}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-300"
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className="relative flex h-full min-h-0 w-full max-w-[460px] flex-col overflow-hidden border-l border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-2xl animate-in slide-in-from-right duration-300"
      >
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[var(--line)] px-5 py-5 sm:px-7">
          <div>
            <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.22em] text-[var(--muted)]">
              W-Style / Shopping
            </p>

            <h2
              id="cart-drawer-title"
              className="text-xl font-bold uppercase tracking-[-0.045em] sm:text-2xl"
            >
              Your Bag
              <span className="ml-2 text-sm font-medium text-[var(--muted)]">
                ({items.reduce((total, item) => total + item.quantity, 0)})
              </span>
            </h2>
          </div>

          <button
            type="button"
            onClick={closeCart}
            aria-label="Close bag"
            className="flex h-11 w-11 items-center justify-center border border-[var(--line)] transition-colors duration-300 hover:bg-[var(--surface-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </header>

        {/* Free Shipping Progress */}
        <section className="border-b border-[var(--line)] bg-[var(--surface-soft)] px-5 py-4 sm:px-7">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.13em]">
              {!freeShippingEnabled
                ? "Nationwide Delivery"
                : subtotalPkr === 0
                ? "Complimentary Shipping"
                : remaining === 0
                  ? "Free Shipping Unlocked"
                  : "You're Almost There"}
            </p>

            <span className="text-[10px] font-semibold text-[var(--muted)]">
              {Math.round(progress)}%
            </span>
          </div>

          {freeShippingEnabled ? (
            <div
              className="h-1 w-full overflow-hidden bg-[var(--line)]"
              role="progressbar"
              aria-label="Free shipping progress"
              aria-valuemin={0}
              aria-valuemax={Math.max(freeShippingThresholdPkr, 1)}
              aria-valuenow={freeShippingThresholdPkr > 0 ? Math.min(subtotalPkr, freeShippingThresholdPkr) : 1}
            >
              <div
                className="h-full bg-[var(--ink)] transition-all duration-700 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          ) : null}

          <p className="mt-3 text-[11px] leading-relaxed text-[var(--muted)]">
            {!freeShippingEnabled
              ? "Free delivery is not currently offered. The configured delivery fee is shown below."
              : subtotalPkr === 0
              ? `Shop for ${formatPKR(freeShippingThresholdPkr)} to unlock free COD shipping.`
              : remaining === 0
                ? "You've unlocked free Cash on Delivery shipping across Pakistan."
                : `Add ${formatPKR(remaining)} more to unlock free shipping.`}
          </p>
        </section>
        {shippingSettingsWarning && (
          <p role="status" className="border border-amber-700/20 bg-amber-50 px-4 py-3 text-[11px] leading-relaxed text-amber-950">
            Store shipping settings could not be refreshed. The final delivery charge will be confirmed at checkout.
          </p>
        )}

        {/* Cart Items */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7">
          {items.length === 0 ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[var(--line)]">
                <span className="text-3xl" aria-hidden="true">
                  0
                </span>
              </div>

              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
                Nothing in your bag yet
              </p>

              <h3 className="mt-3 max-w-[260px] text-2xl font-bold uppercase leading-tight tracking-[-0.045em]">
                Your next favourite starts here.
              </h3>

              <p className="mt-3 max-w-[260px] text-xs leading-relaxed text-[var(--muted)]">
                Explore modern menswear designed for everyday confidence.
              </p>

              <Link
                href="/collections/shalwar-kameez"
                onClick={closeCart}
                className="btn-primary mt-7 inline-flex min-h-12 items-center justify-center px-8 text-[10px] font-bold uppercase tracking-[0.15em]"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {items.map((item) => (
                <article
                  key={item.variant_id}
                  className="flex min-w-0 gap-3 border-b border-[var(--line)] pb-5 sm:gap-4 sm:pb-6"
                >
                  {/* Product Image */}
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="group relative block h-[116px] w-[84px] shrink-0 sm:h-[124px] sm:w-[96px] overflow-hidden bg-[var(--surface-soft)]"
                  >
                    <img
                      src={item.image_url}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      width={96}
                      height={124}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>

                  {/* Product Details */}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeCart}
                          className="line-clamp-2 text-sm font-bold tracking-[-0.02em] transition-colors hover:text-[var(--accent)]"
                        >
                          {item.title}
                        </Link>

                        <p className="mt-2 text-[10px] text-[var(--muted)]">
                          {item.color} · Size {item.size}
                        </p>

                        <p className="mt-1 text-[9px] tracking-wide text-[var(--subtle)]">
                          SKU: {item.sku}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.variant_id)}
                        aria-label={`Remove ${item.title} from bag`}
                        className="shrink-0 text-[10px] font-medium text-[var(--muted)] underline underline-offset-4 transition-colors hover:text-[var(--ink)]"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                      {/* Quantity */}
                      <div className="inline-flex h-9 items-center border border-[var(--line)]">
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(
                              item.variant_id,
                              item.quantity - 1
                            )
                          }
                          aria-label={`Decrease quantity of ${item.title}`}
                          className="flex h-9 w-9 items-center justify-center text-sm transition-colors hover:bg-[var(--surface-soft)]"
                        >
                          −
                        </button>

                        <span
                          className="min-w-7 text-center text-xs font-semibold tabular-nums"
                          aria-live="polite"
                        >
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            updateQty(
                              item.variant_id,
                              item.quantity + 1
                            )
                          }
                          disabled={item.quantity >= item.max_stock}
                          aria-label={`Increase quantity of ${item.title}`}
                          className="flex h-9 w-9 items-center justify-center text-sm transition-colors hover:bg-[var(--surface-soft)] disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>

                      <span className="text-sm font-bold tabular-nums">
                        {formatPKR(item.price_pkr * item.quantity)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Order Summary */}
        {items.length > 0 && (
          <footer className="shrink-0 border-t border-[var(--line)] bg-[var(--surface-soft)] px-4 pb-4 pt-4 sm:px-7 sm:pb-7 sm:pt-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--muted)]">
                  Subtotal
                </span>
                <span className="font-semibold tabular-nums">
                  {formatPKR(subtotalPkr)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--muted)]">
                  Nationwide COD Shipping
                </span>
                <span className="font-semibold">
                  {shippingPkr === 0
                    ? "FREE"
                    : formatPKR(shippingPkr)}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--line)] pt-4">
                <span className="text-xs font-bold uppercase tracking-[0.13em]">
                  Estimated Total
                </span>

                <span className="text-lg font-bold tracking-tight tabular-nums">
                  {formatPKR(totalPkr)}
                </span>
              </div>

              <p className="text-[10px] leading-relaxed text-[var(--muted)]">
                Taxes, if applicable, and final order details will be
                confirmed at checkout.
              </p>
            </div>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="btn-primary mt-5 flex min-h-[52px] w-full items-center justify-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em]"
            >
              Proceed to Checkout
              <span aria-hidden="true">→</span>
            </Link>

            <div className="mt-4 flex items-center justify-center gap-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              <span aria-hidden="true">✓</span>
              Secure ordering · Cash on Delivery
            </div>
          </footer>
        )}
      </aside>
    </div>
  );
}
