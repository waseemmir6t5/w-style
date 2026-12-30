import Link from "next/link";
import type { Product } from "@/types/store";

export function ProductCard({ product }: { product: Product }) {
  const old = product.compare_at_pkr;
  const off = old && old > product.price_pkr ? Math.round((1 - product.price_pkr / old) * 100) : 0;

  return (
    <article className="group min-w-0">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-[#f1f1ee]">
          <img src={product.image_url} alt={product.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          {off > 0 && (
            <span className="absolute left-0 top-3 bg-[#b4122e] px-3 py-1 text-[11px] font-bold text-white">{off}% OFF</span>
          )}
          <span className="absolute inset-x-3 bottom-3 hidden bg-white py-3 text-center text-xs font-bold uppercase group-hover:block">
            Choose options
          </span>
        </div>
        <h3 className="mt-3 line-clamp-2 text-sm font-medium">{product.title}</h3>
        <p className="mt-1 text-sm">
          <span className={off > 0 ? "font-bold text-[#b4122e]" : "font-bold"}>PKR {product.price_pkr.toLocaleString("en-PK")}</span>
          {off > 0 && old && <span className="ml-2 text-xs text-[#8a9098] line-through">PKR {old.toLocaleString("en-PK")}</span>}
        </p>
      </Link>
    </article>
  );
}
