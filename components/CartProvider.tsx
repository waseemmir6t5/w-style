
"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { CartItem } from "@/types/store";

const STORAGE_KEY = "ws_cart_v1";
export const FREE_SHIPPING_PKR = 6000;
export const SHIPPING_FEE_PKR = 250;

interface CartContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  isSearchOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQty: (variantId: number, qty: number) => void;
  removeItem: (variantId: number) => void;
  clearCart: () => void;
  itemCount: number;
  subtotalPkr: number;
  shippingPkr: number;
  totalPkr: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    let restoredItems: CartItem[] | null = null;

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);

      if (raw) {
        const parsed: unknown = JSON.parse(raw);

        if (Array.isArray(parsed)) {
          restoredItems = parsed as CartItem[];
        }
      }
    } catch {
      // Ignore invalid or unavailable local storage.
    }

    queueMicrotask(() => {
      if (restoredItems) {
        setItems(restoredItems);
      }

      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors.
    }
  }, [items, hydrated]);

  const addItem = (incoming: Omit<CartItem, "quantity">, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.variant_id === incoming.variant_id);

      if (idx >= 0) {
        const next = [...prev];
        const cap = Math.max(1, incoming.max_stock || next[idx].max_stock || 25);

        next[idx] = {
          ...next[idx],
          quantity: Math.min(cap, next[idx].quantity + qty),
        };

        return next;
      }

      return [
        ...prev,
        {
          ...incoming,
          quantity: Math.max(1, Math.min(qty, incoming.max_stock || 25)),
        },
      ];
    });

    setIsCartOpen(true);
  };

  const updateQty = (variantId: number, qty: number) => {
    if (qty <= 0) {
      removeItem(variantId);
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.variant_id === variantId
          ? { ...item, quantity: Math.min(item.max_stock || 25, qty) }
          : item
      )
    );
  };

  const removeItem = (variantId: number) => {
    setItems((prev) => prev.filter((item) => item.variant_id !== variantId));
  };

  const clearCart = () => setItems([]);

  const computed = useMemo(() => {
    const itemCount = items.reduce((acc, i) => acc + i.quantity, 0);
    const subtotalPkr = items.reduce((acc, i) => acc + i.price_pkr * i.quantity, 0);

    const shippingPkr =
      subtotalPkr === 0 || subtotalPkr >= FREE_SHIPPING_PKR
        ? 0
        : SHIPPING_FEE_PKR;

    const totalPkr = subtotalPkr + shippingPkr;

    return { itemCount, subtotalPkr, shippingPkr, totalPkr };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        isSearchOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        openSearch: () => setIsSearchOpen(true),
        closeSearch: () => setIsSearchOpen(false),
        addItem,
        updateQty,
        removeItem,
        clearCart,
        ...computed,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);

  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }

  return ctx;
}
