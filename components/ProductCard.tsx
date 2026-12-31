import Link from "next/link";
import type { Product } from "@/types/store";
import { ArrowUpRight } from "lucide-react";
import { SavedProductButton } from "@/components/SavedProductButton";

export function ProductCard({ product }: { product: Product }) {
  const old = product.compare_at_pkr;
  const off =
    old && old > product.price_pkr
      ? Math.round((1 - product.price_pkr / old) * 100)
      : 0;

  return (
    <article className="group relative min-w-0">
      <SavedProductButton
        product={{
          slug: product.slug,
          title: product.title,
          image_url: product.image_url,
          price_pkr: product.price_pkr,
        }}
        className="absolute left-3 top-3 z-10 shadow-sm"
      />
      <Link
        href={`/products/${product.slug}`}
        aria-label={`View ${product.title}`}
        className="block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-4"
      >
        <div className="relative aspect-square overflow-hidden rounded-sm bg-[var(--surface-soft)]">
          <img
            src={product.image_url}
            alt={product.title}
            loading="lazy"
            decoding="async"
            width={600}
            height={800}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />

          {off > 0 && (
            <span className="absolute right-3 top-3 bg-[var(--accent)] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              {off}% OFF
            </span>
          )}

          <span className="product-card-action backdrop-blur-[12px] motion-reduce:backdrop-blur-none absolute inset-x-3 bottom-3 flex translate-y-0 items-center justify-center gap-2 rounded-full px-3 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-[transform,opacity] duration-300 sm:translate-y-3 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100">
            Choose options
            <ArrowUpRight size={15} strokeWidth={2} />
          </span>
        </div>

        <div className="pt-3 sm:pt-4">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-5 tracking-tight text-[var(--ink)] transition-colors group-hover:text-[var(--accent)] sm:text-sm">
            {product.title}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`text-sm font-bold tracking-wide ${off > 0 ? "text-[var(--accent)]" : "text-[var(--ink)]"}`}>
              PKR {product.price_pkr.toLocaleString("en-PK")}
            </span>

            {off > 0 && old && (
              <span className="text-xs text-[var(--muted)] line-through">
                PKR {old.toLocaleString("en-PK")}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}