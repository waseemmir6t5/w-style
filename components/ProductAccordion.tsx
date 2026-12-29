import Link from "next/link";
import type { Product } from "@/types/store";

export function ProductAccordion({ product }: { product: Product }) {
  const items = [
    { title: "Product Details", body: product.description },
    { title: "Fabric", body: product.fabric_info },
    { title: "Care", body: product.care_info },
    { title: "Payment", body: "Cash on Delivery is available." },
  ];

  return (
    <div className="divide-y border-y text-sm">
      {items
        .filter((item) => item.body)
        .map((item) => (
          <details key={item.title} className="py-3">
            <summary className="cursor-pointer font-medium">{item.title}</summary>
            <p className="mt-2 text-[#5b6168]">{item.body}</p>
          </details>
        ))}
      <div className="py-3">
        <Link href="/policies" className="underline">Delivery and return policies</Link>
      </div>
    </div>
  );
}
