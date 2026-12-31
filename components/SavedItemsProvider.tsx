"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface SavedProduct {
  slug: string;
  title: string;
  image_url: string;
  price_pkr: number;
}

export interface SavedLook {
  id: string;
  name: string;
  edit: string;
}

export interface SavedOutfitItem extends SavedProduct {
  size: string;
}

export interface SavedOutfit {
  id: string;
  name: string;
  items: SavedOutfitItem[];
  savedAt: string;
}

interface SavedItemsContextValue {
  ready: boolean;
  products: SavedProduct[];
  looks: SavedLook[];
  outfits: SavedOutfit[];
  toggleProduct: (product: SavedProduct) => void;
  toggleLook: (look: SavedLook) => void;
  saveOutfit: (name: string, items: SavedOutfitItem[]) => void;
  removeOutfit: (id: string) => void;
}

const PRODUCTS_KEY = "ws_saved_products_v1";
const LOOKS_KEY = "ws_saved_looks_v1";
const OUTFITS_KEY = "ws_saved_outfits_v1";

const SavedItemsContext = createContext<SavedItemsContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function isSafeImageUrl(value: string) {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
    return true;
  }
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isSavedProduct(value: unknown): value is SavedProduct {
  if (!isRecord(value)) return false;
  return (
    typeof value.slug === "string" &&
    /^[a-z0-9][a-z0-9_-]{0,159}$/i.test(value.slug) &&
    typeof value.title === "string" &&
    value.title.length > 0 &&
    value.title.length <= 160 &&
    typeof value.image_url === "string" &&
    value.image_url.length <= 2048 &&
    isSafeImageUrl(value.image_url) &&
    typeof value.price_pkr === "number" &&
    Number.isFinite(value.price_pkr) &&
    value.price_pkr >= 0
  );
}

function isSavedLook(value: unknown): value is SavedLook {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    value.id.length <= 160 &&
    typeof value.name === "string" &&
    value.name.length <= 160 &&
    typeof value.edit === "string" &&
    value.edit.length <= 120
  );
}

function isSavedOutfitItem(value: unknown): value is SavedOutfitItem {
  return (
    isSavedProduct(value) &&
    isRecord(value) &&
    typeof value.size === "string" &&
    value.size.length <= 24
  );
}

function isSavedOutfit(value: unknown): value is SavedOutfit {
  if (!isRecord(value) || !Array.isArray(value.items)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.savedAt === "string" &&
    value.items.length > 0 &&
    value.items.length <= 6 &&
    value.items.every(isSavedOutfitItem)
  );
}

function readList<T>(key: string, isValid: (value: unknown) => value is T): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValid).slice(0, 100) : [];
  } catch {
    return [];
  }
}

export function SavedItemsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [looks, setLooks] = useState<SavedLook[]>([]);
  const [outfits, setOutfits] = useState<SavedOutfit[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setProducts(readList(PRODUCTS_KEY, isSavedProduct));
      setLooks(readList(LOOKS_KEY, isSavedLook));
      setOutfits(readList(OUTFITS_KEY, isSavedOutfit));
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
      window.localStorage.setItem(LOOKS_KEY, JSON.stringify(looks));
      window.localStorage.setItem(OUTFITS_KEY, JSON.stringify(outfits));
    } catch {
      // Saved items are optional browser-only convenience state.
    }
  }, [products, looks, outfits, ready]);

  const value = useMemo<SavedItemsContextValue>(
    () => ({
      ready,
      products,
      looks,
      outfits,
      toggleProduct(product) {
        if (!ready || !isSavedProduct(product)) return;
        setProducts((current) =>
          current.some((item) => item.slug === product.slug)
            ? current.filter((item) => item.slug !== product.slug)
            : [product, ...current].slice(0, 100)
        );
      },
      toggleLook(look) {
        if (!ready || !isSavedLook(look)) return;
        setLooks((current) =>
          current.some((item) => item.id === look.id)
            ? current.filter((item) => item.id !== look.id)
            : [look, ...current].slice(0, 100)
        );
      },
      saveOutfit(name, items) {
        const safeName = name.trim().slice(0, 80);
        if (!ready || !safeName || items.length === 0 || items.length > 6 || !items.every(isSavedOutfitItem)) return;
        const id = `outfit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setOutfits((current) => [
          {
            id,
            name: safeName,
            items: items.map((item) => ({
              ...item,
              title: item.title.slice(0, 160),
              size: item.size.slice(0, 24),
            })),
            savedAt: new Date().toISOString(),
          },
          ...current,
        ].slice(0, 100));
      },
      removeOutfit(id) {
        setOutfits((current) => current.filter((item) => item.id !== id));
      },
    }),
    [looks, outfits, products, ready]
  );

  return (
    <SavedItemsContext.Provider value={value}>
      {children}
    </SavedItemsContext.Provider>
  );
}

export function useSavedItems() {
  const context = useContext(SavedItemsContext);
  if (!context) {
    throw new Error("useSavedItems must be used within SavedItemsProvider.");
  }
  return context;
}
