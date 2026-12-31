"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

export function StorefrontLiveRefresh() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const refreshable =
      pathname === "/" ||
      pathname === "/products" ||
      pathname.startsWith("/products/") ||
      pathname === "/dashboard" ||
      pathname === "/admin";

    if (!refreshable) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [pathname, router]);

  return null;
}
