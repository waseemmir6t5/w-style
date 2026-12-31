import Link from "next/link";
import type { Product } from "@/types/store";
import { ArrowUpRight } from "lucide-react";

export function ProductCard({ product }: { product: Product }) {
  const old = product.compare_at_pkr;
  const off =
    old && old > product.price_pkr
      ? Math.round((1 - product.price_pkr / old) * 100)
      : 0;

  return (
    <article className="group min-w-0">
      <Link
        href={`/products/${product.slug}`}
        aria-label={`View ${product.title}`}
        className="block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B32] focus-visible:ring-offset-4"
      >
        <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-[#E9E5DC]">
          <img
            src={product.image_url}
            alt={product.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />

          {off > 0 && (
            <span className="absolute left-3 top-3 bg-[#A52B32] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              {off}% OFF
            </span>
          )}

          <span className="absolute inset-x-3 bottom-3 flex translate-y-0 items-center justify-center gap-2 rounded-sm bg-[#171717] px-3 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-all duration-300 sm:translate-y-3 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100">
            Choose options
            <ArrowUpRight size={15} strokeWidth={2} />
          </span>
        </div>

        <div className="pt-3 sm:pt-4">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-5 tracking-tight text-[#171717] transition-colors group-hover:text-[#A52B32] sm:text-sm">
            {product.title}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`text-sm font-bold tracking-wide ${off > 0 ? "text-[#A52B32]" : "text-[#171717]"}`}>
              PKR {product.price_pkr.toLocaleString("en-PK")}
            </span>

            {off > 0 && old && (
              <span className="text-xs text-[#6A655E] line-through">
                PKR {old.toLocaleString("en-PK")}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}