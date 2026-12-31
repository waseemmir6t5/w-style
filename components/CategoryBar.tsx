"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["All", "/products"], ["Shalwar Kameez", "/collections/shalwar-kameez"],
  ["Shirts", "/collections/shirts"], ["T-Shirts", "/collections/t-shirts"],
  ["Jackets", "/collections/jackets"], ["Trousers", "/collections/trousers"],
  ["Jeans", "/collections/jeans"], ["Shoes", "/collections/shoes"],
  ["Track Order", "/track-order"],
];

export function CategoryBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Categories" className="flex gap-2 overflow-x-auto border-t border-[#e5e5e0] bg-white px-4 py-2 lg:justify-center">
      {links.map(([label, href]) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
          className={"shrink-0 rounded-full px-4 py-2 text-xs font-bold uppercase " + (pathname === href ? "bg-[#b4532a] text-white" : "text-[#123c32] hover:bg-[#f6f1e7]")}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
