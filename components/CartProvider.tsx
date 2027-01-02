
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { CartItem } from "@/types/store";

const STORAGE_KEY = "ws_cart_v1";

export const FREE_SHIPPING_PKR = 6000;
export const SHIPPING_FEE_PKR = 250;
interface ShippingSettings {
  free_shipping_enabled: boolean;
  free_shipping_threshold_pkr: number;
  flat_shipping_fee_pkr: number;
}

function isShippingSettings(value: unknown): value is ShippingSettings {
  if (!value || typeof value !== "object") return false;
  const settings = value as Record<string, unknown>;
  return (
    typeof settings.free_shipping_enabled === "boolean" &&
    typeof settings.free_shipping_threshold_pkr === "number" &&
    Number.isFinite(settings.free_shipping_threshold_pkr) &&
    settings.free_shipping_threshold_pkr >= 0 &&
    typeof settings.flat_shipping_fee_pkr === "number" &&
    Number.isFinite(settings.flat_shipping_fee_pkr) &&
    settings.flat_shipping_fee_pkr >= 0
  );
}

interface CartContextValue {
  hydrated: boolean;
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
  amountForFreeShipping: number;
  freeShippingEnabled: boolean;
  freeShippingThresholdPkr: number;
  shippingSettingsWarning: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

/* Validate cart data restored from browser storage. */
function isValidCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.variant_id === "number" &&
    Number.isInteger(item.variant_id) &&
    typeof item.product_id === "number" &&
    typeof item.slug === "string" &&
    typeof item.title === "string" &&
    typeof item.sku === "string" &&
    typeof item.size === "string" &&
    typeof item.color === "string" &&
    typeof item.price_pkr === "number" &&
    Number.isFinite(item.price_pkr) &&
    item.price_pkr >= 0 &&
    typeof item.image_url === "string" &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    typeof item.max_stock === "number" &&
    Number.isInteger(item.max_stock) &&
    item.max_stock > 0
  );
}

function normalizeQuantity(qty: number) {
  if (!Number.isFinite(qty)) return 1;
  return Math.max(1, Math.floor(qty));
}

export function CartProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [shippingSettings, setShippingSettings] =
    useState<ShippingSettings>({
      free_shipping_enabled: true,
      free_shipping_threshold_pkr: FREE_SHIPPING_PKR,
      flat_shipping_fee_pkr: SHIPPING_FEE_PKR,
    });
  const [shippingSettingsWarning, setShippingSettingsWarning] = useState(false);

  /* Load owner-controlled shipping settings. */
  useEffect(() => {
    if (window.location.pathname === "/admin-preview") return;

    let cancelled = false;

    async function loadShippingSettings() {
      try {
        const response = await fetch("/api/shipping", {
          cache: "no-store",
        });

        const payload: unknown = await response.json();
        if (!response.ok || !payload || typeof payload !== "object") {
          throw new Error("Store shipping settings could not be loaded.");
        }

        const responseBody = payload as { ok?: unknown; settings?: unknown };
        if (responseBody.ok !== true || !isShippingSettings(responseBody.settings)) {
          throw new Error("Store returned invalid shipping settings.");
        }

        if (!cancelled) {
          setShippingSettings(responseBody.settings);
          setShippingSettingsWarning(false);
        }
      } catch (caught) {
        if (caught instanceof Error && caught.name === "AbortError") return;
        console.error("Could not load current store shipping settings:", caught);
        if (!cancelled) setShippingSettingsWarning(true);
      }
    }

    void loadShippingSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  /* Restore cart from local storage. */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);

      if (raw) {
        const parsed: unknown = JSON.parse(raw);

        if (Array.isArray(parsed)) {
          const restoredItems = parsed
            .filter(isValidCartItem)
            .map((item) => ({
              ...item,
              quantity: Math.min(item.quantity, item.max_stock),
            }));

          window.setTimeout(() => { setItems(restoredItems); }, 0);
        }
      }
    } catch {
      // Ignore invalid or unavailable browser storage.
    } finally {
      window.setTimeout(() => { setHydrated(true); }, 0);
    }
  }, []);

  /* Persist cart after hydration. */
  useEffect(() => {
    if (!hydrated) return;

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(items)
      );
    } catch {
      // Ignore storage errors.
    }
  }, [items, hydrated]);

  /* Add a product variant to cart. */
  const addItem = (
    incoming: Omit<CartItem, "quantity">,
    qty = 1
  ) => {
    const stock = Number.isFinite(incoming.max_stock)
      ? Math.floor(incoming.max_stock)
      : 0;

    if (stock <= 0) return;

    const requestedQty = normalizeQuantity(qty);

    setItems((previousItems) => {
      const existingIndex = previousItems.findIndex(
        (item) => item.variant_id === incoming.variant_id
      );

      if (existingIndex !== -1) {
        const nextItems = [...previousItems];
        const existingItem = nextItems[existingIndex];

        const updatedQuantity = Math.min(
          stock,
          existingItem.quantity + requestedQty
        );

        nextItems[existingIndex] = {
          ...existingItem,
          ...incoming,
          quantity: updatedQuantity,
          max_stock: stock,
        };

        return nextItems;
      }

      return [
        ...previousItems,
        {
          ...incoming,
          max_stock: stock,
          quantity: Math.min(requestedQty, stock),
        },
      ];
    });

    setIsCartOpen(true);
  };

  /* Update item quantity. */
  const updateQty = (variantId: number, qty: number) => {
    if (!Number.isFinite(qty) || qty <= 0) {
      removeItem(variantId);
      return;
    }

    const requestedQty = Math.floor(qty);

    setItems((previousItems) =>
      previousItems
        .map((item) => {
          if (item.variant_id !== variantId) return item;

          const stock = Math.max(0, item.max_stock);

          return {
            ...item,
            quantity: Math.min(requestedQty, stock),
          };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  /* Remove a specific variant. */
  const removeItem = (variantId: number) => {
    setItems((previousItems) =>
      previousItems.filter(
        (item) => item.variant_id !== variantId
      )
    );
  };

  /* Empty the entire cart. */
  const clearCart = () => {
    setItems([]);
  };

  /* Calculate cart totals and shipping. */
  const computed = useMemo(() => {
    const itemCount = items.reduce(
      (total, item) => total + item.quantity,
      0
    );

    const subtotalPkr = items.reduce(
      (total, item) =>
        total + item.price_pkr * item.quantity,
      0
    );

    const qualifiesForFreeShipping =
      shippingSettings.free_shipping_enabled &&
      subtotalPkr >= shippingSettings.free_shipping_threshold_pkr;

    const shippingPkr =
      subtotalPkr === 0 || qualifiesForFreeShipping
        ? 0
        : shippingSettings.flat_shipping_fee_pkr;

    const totalPkr = subtotalPkr + shippingPkr;

    const amountForFreeShipping = shippingSettings.free_shipping_enabled
      ? Math.max(0, shippingSettings.free_shipping_threshold_pkr - subtotalPkr)
      : 0;

    return {
      itemCount,
      subtotalPkr,
      shippingPkr,
      totalPkr,
      amountForFreeShipping,
    };
  }, [items, shippingSettings]);

  return (
    <CartContext.Provider
      value={{
        hydrated,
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

        itemCount: computed.itemCount,
        subtotalPkr: computed.subtotalPkr,
        shippingPkr: computed.shippingPkr,
        totalPkr: computed.totalPkr,
        amountForFreeShipping: computed.amountForFreeShipping,
        freeShippingEnabled: shippingSettings.free_shipping_enabled,
        freeShippingThresholdPkr: shippingSettings.free_shipping_threshold_pkr,
        shippingSettingsWarning,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used within CartProvider"
    );
  }

  return context;
}



