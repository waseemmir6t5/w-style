"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const links = [
  ["All Products", "/products"],
  ["Shalwar Kameez", "/collections/shalwar-kameez"],
  ["Shirts", "/collections/shirts"],
  ["Trousers", "/collections/trousers"],
  ["T-Shirts", "/collections/t-shirts"],
  ["Jackets", "/collections/jackets"],
  ["Jeans", "/collections/jeans"],
  ["Shoes", "/collections/shoes"],
  ["Outfit Builder", "/outfit-builder"],
  ["Runway", "/runway"],
  ["Track Order", "/track-order"],
];

export function CategoryBar() {
  const pathname = usePathname();
  const [dynamicLinks, setDynamicLinks] = useState<[string, string][]>([]);

  useEffect(() => {
    if (pathname === "/admin-preview") return;

    const controller = new AbortController();

    async function refreshCategories() {
      try {
        const response = await fetch("/api/categories", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok || !data.ok || !Array.isArray(data.categories)) {
          throw new Error(data.error || "Categories could not be loaded.");
        }

        setDynamicLinks(data.categories.map((category: { slug: string; name: string }) => [
          category.name,
          `/collections/${encodeURIComponent(category.slug)}`,
        ]));
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Storefront category refresh failed:", error.message);
        }
      }
    }

    void refreshCategories();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshCategories();
    }, 15000);

    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, [pathname]);

  const allLinks = [...links];
  const knownHrefs = new Set(links.map(([, href]) => href));
  for (const link of pathname === "/admin-preview" ? [] : dynamicLinks) {
    if (!knownHrefs.has(link[1])) {
      allLinks.push(link);
      knownHrefs.add(link[1]);
    }
  }

  return (
    <nav
      aria-label="Categories"
      className="hidden border-t border-[var(--line)] bg-[var(--bg)] lg:block"
    >
      <div className="scrollbar-hide container-store flex items-center gap-1 overflow-x-auto py-1.5 sm:gap-2 lg:justify-center">
        {allLinks.map(([label, href]) => {
          const active =
            pathname === href ||
            (href !== "/products" &&
              href.startsWith("/collections/") &&
              pathname.startsWith(`${href}/`));

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-10 shrink-0 items-center px-3 text-[10px] font-bold uppercase tracking-[0.12em] transition-colors duration-200 sm:px-4 sm:text-[11px] ${
                active
                  ? "text-[var(--accent)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {label}
              <span
                aria-hidden="true"
                className={`absolute inset-x-3 bottom-0 h-[2px] origin-center bg-[var(--accent)] transition-transform duration-200 ${
                  active ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}