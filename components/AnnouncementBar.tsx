"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type AnnouncementResponse = {
  ok?: boolean;
  announcement?: { message: string } | null;
  error?: string;
};

export function AnnouncementBar() {
  const pathname = usePathname();
  const isAdminPreview =
    pathname === "/admin-preview" || pathname.startsWith("/admin-preview/");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAdminPreview) return;

    const controller = new AbortController();
    async function loadAnnouncement() {
      setError("");
      try {
        const response = await fetch("/api/storefront-promo", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = (await response.json()) as AnnouncementResponse;
        if (!response.ok || data.ok !== true) {
          throw new Error(data.error || "Could not load the current announcement.");
        }
        setMessage(data.announcement?.message ?? null);
        setError("");
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") {
          console.error("Storefront announcement could not be loaded:", caught);
          setError("Store announcement is temporarily unavailable.");
        }
      }
    }
    void loadAnnouncement();
    return () => controller.abort();
  }, [isAdminPreview]);

  if (isAdminPreview) return null;
  if (error) {
    return (
      <div role="status" aria-label="Shipping announcement" className="w-full bg-[var(--accent-dark)] px-3 py-2.5 text-center text-[9px] text-white/80 sm:text-[11px]">
        {error}
      </div>
    );
  }
  if (!message) return null;

  return (
    <div
      role="region"
      aria-label="Store announcement"
      className="relative w-full overflow-hidden bg-[var(--accent-dark)] px-3 py-2.5 text-center text-white sm:px-4"
    >
      <p className="text-[9px] font-medium uppercase tracking-[0.12em] sm:text-[11px] sm:tracking-[0.16em]">
        {message}
      </p>
    </div>
  );
}
