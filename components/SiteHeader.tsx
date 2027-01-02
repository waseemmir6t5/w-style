
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCart } from "./CartProvider";
import { BagIcon, SearchIcon, UserIcon } from "./Icons";
import { CartDrawer } from "./CartDrawer";
import { SearchDrawer } from "./SearchDrawer";
import { CategoryBar } from "./CategoryBar";
import type { SessionUser } from "@/types/store";

const navigation = [
  {
    label: "Shalwar Kameez",
    href: "/collections/shalwar-kameez",
  },
  {
    label: "Shirts",
    href: "/collections/shirts",
  },
  {
    label: "Trousers",
    href: "/collections/trousers",
  },
  { label: "T-Shirts", href: "/collections/t-shirts" }, { label: "Jackets", href: "/collections/jackets" }, { label: "Jeans", href: "/collections/jeans" }, { label: "Shoes", href: "/collections/shoes" },
  { label: "Outfit Builder", href: "/outfit-builder" },
  { label: "Runway", href: "/runway" },
  {
    label: "All Products",
    href: "/products",
  },
  {
    label: "Track Order",
    href: "/track-order",
  },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { itemCount, hydrated, isCartOpen, openCart, closeCart, openSearch } = useCart();

  const [user, setUser] = useState<SessionUser | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileNavigationRef = useRef<HTMLDivElement>(null);
  const headerMounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    if (pathname === "/admin-preview") {
      return () => {
        active = false;
        controller.abort();
      };
    }

    async function loadUser() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) return;

        const data = await response.json();

        if (active && data?.ok && data.user) {
          setUser(data.user);
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          // Public navigation remains available if authentication lookup fails.
        }
      }
    }

    loadUser();

    return () => {
      active = false;
      controller.abort();
    };
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/admin-preview" && isCartOpen) closeCart();
  }, [pathname, isCartOpen, closeCart]);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }

  useEffect(() => {
    if (!mobileMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const firstLink =
      mobileNavigationRef.current?.querySelector<HTMLAnchorElement>("a");

    firstLink?.focus();
  }, [mobileMenuOpen]);

  const visibleUser = pathname === "/admin-preview" ? null : user;
  const accountHref =
    visibleUser?.role === "admin"
      ? "/admin"
      : visibleUser
        ? "/dashboard"
        : "/login";

  const accountLabel = visibleUser
    ? visibleUser.role === "admin"
      ? "Admin"
      : "Account"
    : "Login";

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Logout failed. Please try again.");
      }

      setUser(null);
      setAccountMenuOpen(false);
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error(error);
      setLoggingOut(false);
    }
  }

  function isActive(href: string) {
    if (href === "/products") {
      return pathname === "/products";
    }

    if (href.startsWith("/collections/")) {
      return pathname === href || pathname.startsWith(`${href}/`);
    }

    return pathname === href;
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/95 text-[var(--ink)] shadow-[0_2px_12px_rgba(0,0,0,0.025)] backdrop-blur-xl transition-colors duration-200">

        {/* MAIN HEADER */}
        <div className="container-store flex h-[68px] items-center justify-between gap-3 sm:h-[72px] lg:gap-8">

          {/* BRAND */}
          <Link
            href="/"
            aria-label="W-Style homepage"
            onClick={closeMobileMenu}
            className="group flex shrink-0 flex-col justify-center"
          >
            <span className="font-serif text-[22px] font-normal leading-none tracking-[-0.035em] text-[var(--ink)] transition-opacity duration-200 group-hover:opacity-70 sm:text-[24px]">
              W-STYLE
            </span>

            <span className="mt-1.5 text-[8px] font-medium uppercase tracking-[0.28em] text-[var(--muted)]">
              Modern Menswear
            </span>
          </Link>

          {/* HEADER ACTIONS */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">

            {/* SEARCH */}
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search products"
              className="icon-button text-[var(--ink)] transition-opacity hover:opacity-60"
            >
              <SearchIcon className="h-5 w-5" />
            </button>

            {/* ACCOUNT */}
            <div className="relative">
              {visibleUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((open) => !open)}
                    aria-label="Open account settings"
                    aria-expanded={accountMenuOpen}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--surface)] text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                  >
                    {(visibleUser.name.trim().charAt(0) || "U").toUpperCase()}
                  </button>

                  {accountMenuOpen && (
                    <div className="absolute right-0 top-full z-50 mt-3 w-56 border border-[var(--line)] bg-[var(--surface)] p-2 shadow-xl">
                      <div className="border-b border-[var(--line)] px-3 py-3">
                        <p className="truncate text-sm font-semibold text-[var(--ink)]">
                          {visibleUser.name}
                        </p>
                        <p className="mt-1 truncate text-xs text-[var(--muted)]">
                          {visibleUser.email}
                        </p>
                        <p className="mt-2 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
                          {visibleUser.role}
                        </p>
                      </div>

                      <div className="py-1">
                        {visibleUser.role === "admin" ? (
                          <Link
                            href="/admin"
                            onClick={() => setAccountMenuOpen(false)}
                            className="block px-3 py-2.5 text-xs font-medium hover:bg-[var(--surface-soft)]"
                          >
                            Admin Dashboard
                          </Link>
                        ) : (
                          <>
                            <Link
                              href="/dashboard"
                              onClick={() => setAccountMenuOpen(false)}
                              className="block px-3 py-2.5 text-xs font-medium hover:bg-[var(--surface-soft)]"
                            >
                              My Account
                            </Link>
                            <Link
                              href="/track-order"
                              onClick={() => setAccountMenuOpen(false)}
                              className="block px-3 py-2.5 text-xs font-medium hover:bg-[var(--surface-soft)]"
                            >
                              Track Order
                            </Link>
                          </>
                        )}

                        <Link
                          href="/forgot-password"
                          onClick={() => setAccountMenuOpen(false)}
                          className="block px-3 py-2.5 text-xs font-medium hover:bg-[var(--surface-soft)]"
                        >
                          Password Reset
                        </Link>
                      </div>

                      <div className="border-t border-[var(--line)] pt-1">
                        <button
                          type="button"
                          onClick={() => void handleLogout()}
                          disabled={loggingOut}
                          className="w-full px-3 py-2.5 text-left text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {loggingOut ? "Signing out..." : "Logout"}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  href={accountHref}
                  aria-label="Sign in"
                  className="icon-button flex items-center gap-1.5 text-[var(--ink)] transition-opacity hover:opacity-60"
                >
                  <UserIcon className="h-5 w-5" />
                  <span className="hidden text-[11px] font-medium sm:inline">
                    {accountLabel}
                  </span>
                </Link>
              )}
            </div>

            {/* SHOPPING BAG */}
            {pathname !== "/admin-preview" && (
              <button
                type="button"
                onClick={openCart}
                aria-label={`Open shopping bag, ${headerMounted && hydrated ? itemCount : 0} items`}
                className="icon-button relative text-[var(--ink)] transition-opacity hover:opacity-60"
              >
                <BagIcon className="h-5 w-5" />

                {headerMounted && hydrated && itemCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--ink)] px-1 text-[10px] font-semibold text-[var(--button-text)] ring-2 ring-[var(--bg)]"
                  >
                    {itemCount > 99 ? "99+" : itemCount}
                  </span>
                )}
              </button>
            )}

            {/* MOBILE MENU BUTTON */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={
                mobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              className="icon-button ml-1 text-[var(--ink)] transition-opacity hover:opacity-60 lg:hidden"
            >
              {mobileMenuOpen ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  className="h-5 w-5"
                >
                  <path d="m18 6-12 12M6 6l12 12" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  className="h-5 w-5"
                >
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* MOBILE NAVIGATION */}
        <div
          id="mobile-navigation"
          ref={mobileNavigationRef}
          aria-hidden={!mobileMenuOpen}
          inert={!mobileMenuOpen}
          className={`overflow-hidden border-t border-[var(--line)] bg-[var(--bg)] transition-[max-height,opacity] duration-300 motion-reduce:transition-none lg:hidden ${
            mobileMenuOpen
              ? "max-h-[560px] opacity-100"
              : "pointer-events-none max-h-0 opacity-0"
          }`}
        >
          <nav
            aria-label="Mobile navigation"
            className="container-store py-3"
          >
            {navigation.map((item) => {
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={closeMobileMenu}
                  className={`flex min-h-[52px] items-center justify-between border-b border-[var(--line)] text-sm transition-colors duration-200 last:border-b-0 ${
                    active
                      ? "font-semibold text-[var(--ink)]"
                      : "font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-4 w-0.5 bg-[var(--accent)]"
                      />
                    )}

                    {item.label}
                  </span>

                  <span
                    aria-hidden="true"
                    className="flex items-center text-[var(--muted)] transition-transform duration-200 group-hover:translate-x-1"
                  >
                    <span className="h-2 w-2 rotate-45 border-r border-t border-current" />
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
        <CategoryBar />
      </header>

      {/* EXISTING SHOPPING DRAWERS */}
      <SearchDrawer />
      <CartDrawer />
    </>
  );
}




