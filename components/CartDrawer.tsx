"use client";

import Link from "next/link";
import { FREE_SHIPPING_PKR, useCart } from "./CartProvider";
import { CloseIcon } from "./Icons";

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
  } = useCart();

  if (!isCartOpen) return null;

  const remaining = Math.max(0, FREE_SHIPPING_PKR - subtotalPkr);

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex justify-end">
      <div className="w-full max-w-md bg-white h-full flex flex-col">
        <div className="p-4 border-b border-[#e5e5e0] flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide">Your Bag ({items.length})</h2>
          <button type="button" onClick={closeCart} aria-label="Close bag" className="p-1">
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-[#f7f7f5] text-xs text-[#5b6168] border-b border-[#e5e5e0]">
          {subtotalPkr === 0
            ? "Add items to unlock free COD shipping at PKR 6,000."
            : remaining === 0
              ? "Unlocked: Free Cash on Delivery shipping across Pakistan."
              : `Add PKR ${remaining.toLocaleString()} more for free COD shipping.`}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm text-[#5b6168]">Your shopping bag is currently empty.</p>
              <Link href="/collections/shalwar-kameez" onClick={closeCart} className="btn-secondary">
                Explore Collection
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.variant_id} className="flex gap-3 border-b border-[#e5e5e0] pb-4">
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="w-16 h-20 object-cover bg-[#f7f7f5]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={closeCart}
                      className="text-sm font-medium truncate hover:underline"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variant_id)}
                      className="text-xs text-[#5b6168] hover:text-[#111315]"
                    >
                      Remove
                    </button>
                  </div>
                  <p className="text-xs text-[#5b6168] mt-0.5">
                    {item.color} · Size {item.size} · {item.sku}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#e5e5e0]">
                      <button
                        type="button"
                        onClick={() => updateQty(item.variant_id, item.quantity - 1)}
                        className="px-2.5 py-1 text-xs"
                      >
                        -
                      </button>
                      <span className="px-2.5 py-1 text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.variant_id, item.quantity + 1)}
                        className="px-2.5 py-1 text-xs"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-sm font-semibold">
                      PKR {(item.price_pkr * item.quantity).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-4 border-t border-[#e5e5e0] space-y-2 bg-[#f7f7f5]">
            <div className="flex justify-between text-xs text-[#5b6168]">
              <span>Subtotal</span>
              <span>PKR {subtotalPkr.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs text-[#5b6168]">
              <span>COD Shipping</span>
              <span>{shippingPkr === 0 ? "FREE" : `PKR ${shippingPkr.toLocaleString()}`}</span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-1 border-t border-[#e5e5e0]">
              <span>Total</span>
              <span>PKR {totalPkr.toLocaleString()}</span>
            </div>
            <Link href="/checkout" onClick={closeCart} className="btn-primary w-full mt-2">
              Proceed to COD Checkout
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}