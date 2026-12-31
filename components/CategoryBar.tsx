"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["All", "/products"],
  ["Shalwar Kameez", "/collections/shalwar-kameez"],
  ["Shirts", "/collections/shirts"],
  ["T-Shirts", "/collections/t-shirts"],
  ["Jackets", "/collections/jackets"],
  ["Trousers", "/collections/trousers"],
  ["Jeans", "/collections/jeans"],
  ["Shoes", "/collections/shoes"],
  ["Track Order", "/track-order"],
];

export function CategoryBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Categories"
      className="border-t border-[var(--line)] bg-[var(--bg)]"
    >
      <div className="scrollbar-hide container-store flex items-center gap-1 overflow-x-auto py-1.5 sm:gap-2 lg:justify-center">
        {links.map(([label, href]) => {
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