
import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { SavedItemsProvider } from "@/components/SavedItemsProvider";
import { StorefrontLiveRefresh } from "@/components/StorefrontLiveRefresh";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: {
    default: "W-Style | Modern Menswear",
    template: "%s | W-Style",
  },
  description:
    "Discover premium modern menswear at W-Style. Explore shalwar kameez, twill shirts and breathable trousers with Cash on Delivery across Pakistan.",
  applicationName: "W-Style",
  openGraph: {
    type: "website",
    siteName: "W-Style",
    title: "W-Style | Modern Menswear",
    description:
      "Discover modern menswear with confident style, quality and convenient Cash on Delivery across Pakistan.",
    locale: "en_PK",
  },
  twitter: {
    card: "summary_large_image",
    title: "W-Style | Modern Menswear",
    description:
      "Explore modern menswear with Cash on Delivery across Pakistan.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="font-sans antialiased min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] transition-colors duration-200">
        <CartProvider>
          <SavedItemsProvider>
            <Suspense fallback={null}>
              <StorefrontLiveRefresh />
            </Suspense>
            <Suspense fallback={<div aria-hidden="true" className="min-h-8 bg-[var(--accent-dark)]" />}>
              <AnnouncementBar />
            </Suspense>

            <Suspense
              fallback={
                <div
                  aria-hidden="true"
                  className="h-[72px] border-b border-[var(--line)] bg-[var(--bg)]"
                />
              }
            >
              <SiteHeader />
            </Suspense>

            <main className="flex-1">{children}</main>

            <SiteFooter />
          </SavedItemsProvider>
        </CartProvider>
      </body>
    </html>
  );
}
