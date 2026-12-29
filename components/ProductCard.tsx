import Link from "next/link";
import type { Product } from "@/types/store";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] bg-[#f7f7f5] border border-[#e5e5e0] overflow-hidden">
        <img
          src={product.image_url}
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
        />
        {product.badge && (
          <span className="absolute top-2.5 left-2.5 bg-white border border-[#e5e5e0] px-2 py-0.5 text-[11px] font-medium text-[#111315]">
            {product.badge}
          </span>
        )}
      </div>
      <div className="pt-3 space-y-1">
        <p className="text-sm font-medium text-[#111315] group-hover:underline">{product.title}</p>
        {product.subtitle && (
          <p className="text-xs text-[#5b6168] line-clamp-1">{product.subtitle}</p>
        )}
        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold text-[#111315]">PKR {product.price_pkr.toLocaleString()}</span>
          {product.compare_at_pkr && product.compare_at_pkr > product.price_pkr && (
            <span className="text-xs text-[#5b6168] line-through">
              PKR {product.compare_at_pkr.toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}