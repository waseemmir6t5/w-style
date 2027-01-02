import Link from "next/link";
import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import { FilterBar } from "@/components/FilterBar";
import type { Category, Product } from "@/types/store";

export type Search = Record<string, string | string[] | undefined>;

const SORTS: Record<string, [string, string]> = {
  featured: ["Featured", "p.is_featured DESC, p.id DESC"],
  newest: ["Newest first", "p.created_at DESC, p.id DESC"],
  price_asc: ["Price: Low to High", "p.price_pkr ASC, p.id ASC"],
  price_desc: ["Price: High to Low", "p.price_pkr DESC, p.id DESC"],
  name: ["Name: A to Z", "p.title ASC, p.id ASC"],
};
const PRICES: Record<string, [string, number, number]> = {
  a: ["Under PKR 2,000", 0, 1999],
  b: ["PKR 2,000 - 3,999", 2000, 3999],
  c: ["PKR 4,000 - 5,999", 4000, 5999],
  d: ["PKR 6,000 and above", 6000, 10000000],
};
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const PER_PAGE = 24;

export async function ProductListing({
  slug,
  search,
  showHeading = true,
}: {
  slug?: string;
  search: Search;
  showHeading?: boolean;
}) {
  const get = (k: string) => (typeof search[k] === "string" ? (search[k] as string).trim() : "");
  const q = get("q"), size = get("size"), color = get("color");
  const price = Object.hasOwn(PRICES, get("price")) ? get("price") : "";
  const sort = Object.hasOwn(SORTS, get("sort")) ? get("sort") : "featured";
  const sale = get("sale") === "1", stock = get("stock") === "1";
  const page = Math.min(1000, Math.max(1, Math.floor(Number(get("page"))) || 1));

  let category: Category | undefined;
  if (slug && slug !== "all") {
    category = (await pool.query<Category>(
      "SELECT * FROM categories WHERE slug = $1 AND is_active = TRUE",
      [slug]
    )).rows[0];
    if (!category) notFound();
  }
  const catSlug = category?.slug ?? null;

  const [variants, result] = await Promise.all([
    pool.query<{ size: string; color: string; color_hex: string }>(
      `SELECT DISTINCT v.size, v.color, v.color_hex FROM product_variants v
       JOIN products p ON p.id = v.product_id LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = TRUE AND v.stock_qty > 0
         AND (p.category_id IS NULL OR c.is_active = TRUE)
         AND ($1::text IS NULL OR c.slug = $1)`, [catSlug]),
    pool.query<Product & { total: string }>(
      `SELECT p.*, c.slug AS category_slug, c.name AS category_name, COUNT(*) OVER() AS total,
         COALESCE((SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order LIMIT 1),
           c.image_url, '/images/suit-dusty-blue.svg') AS image_url
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = TRUE
         AND (p.category_id IS NULL OR c.is_active = TRUE)
         AND ($1::text IS NULL OR c.slug = $1)
         AND (($2::text IS NULL AND $3::text IS NULL) OR EXISTS (SELECT 1 FROM product_variants v
              WHERE v.product_id = p.id AND v.stock_qty > 0
                AND ($2::text IS NULL OR v.size = $2) AND ($3::text IS NULL OR v.color = $3)))
         AND p.price_pkr BETWEEN $4 AND $5
         AND ($6::text IS NULL OR p.title ILIKE '%' || $6 || '%')
         AND ($7::boolean = FALSE OR p.compare_at_pkr > p.price_pkr)
         AND ($8::boolean = FALSE OR EXISTS (SELECT 1 FROM product_variants s WHERE s.product_id = p.id AND s.stock_qty > 0))
       ORDER BY ${SORTS[sort][1]} LIMIT $9 OFFSET $10`,
      [catSlug, size || null, color || null, price ? PRICES[price][1] : 0, price ? PRICES[price][2] : 10000000,
       q || null, sale, stock, PER_PAGE, (page - 1) * PER_PAGE]),
  ]);

  const rank = (s: string) => (SIZES.includes(s) ? SIZES.indexOf(s) : 99);
  const sizes = [...new Set(variants.rows.map((v) => v.size))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, undefined, { numeric: true }));
  const colorHexByName = new Map<string, string>();
  for (const variant of variants.rows) {
    if (!colorHexByName.has(variant.color)) {
      colorHexByName.set(
        variant.color,
        /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(variant.color_hex) ? variant.color_hex : "#c9c9c9"
      );
    }
  }
  const colors = [...colorHexByName].map(([name, hex]) => ({ name, hex }))
    .sort((first, second) => first.name.localeCompare(second.name));
  const total = Number(result.rows[0]?.total ?? 0);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const base = slug ? "/collections/" + slug : "/products";

  const active: Record<string, string> = {};
  if (q) active.q = q;
  if (size) active.size = size;
  if (color) active.color = color;
  if (price) active.price = price;
  if (sale) active.sale = "1";
  if (stock) active.stock = "1";
  if (sort !== "featured") active.sort = sort;
  const url = (params: Record<string, string>) => base + "?" + new URLSearchParams(params).toString();
  const without = (key: string) => url(Object.fromEntries(Object.entries(active).filter(([k]) => k !== key)));
  const chips = Object.entries(active).filter(([k]) => k !== "sort");

  return (
    <div className="container-store space-y-8 py-8 text-[var(--ink)] sm:py-10 lg:space-y-10 lg:py-14">
      {showHeading && (
        <div className="text-center">
          <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl lg:text-5xl">{category?.name ?? "All Products"}</h1>
          <p className="mt-3 text-sm text-[var(--muted)]">{total} products</p>
        </div>
      )}

      <FilterBar
        key={base}
        action={base}
        values={{ q, size, color, price, sort, sale, stock }}
        sizes={sizes}
        colors={colors}
        prices={Object.entries(PRICES).map(([v, [label]]): [string, string] => [v, label])}
        sorts={Object.entries(SORTS).map(([v, [label]]): [string, string] => [v, label])}
      />

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {chips.map(([k, v]) => (
            <Link key={k} href={without(k)} className="inline-flex items-center gap-2 rounded-sm border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2 text-[var(--ink)] transition-colors hover:border-[var(--accent)]">
              {k === "price" ? PRICES[v][0] : k === "sale" ? "On sale" : k === "stock" ? "In stock" : v} x
            </Link>
          ))}
          <Link href={base} className="px-3 py-2 font-semibold text-[var(--accent)] underline underline-offset-4">Clear all</Link>
        </div>
      )}

      {result.rows.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3 lg:gap-x-7 xl:grid-cols-4">
          {result.rows.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      ) : (
        <p className="rounded-sm border border-[var(--line)] bg-[var(--surface-soft)] px-5 py-20 text-center text-sm leading-7 text-[var(--muted)]">No products found. <Link href={base} className="underline">Clear filters</Link></p>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-3 pt-6 text-sm">
          {page > 1 && <Link href={url({ ...active, page: String(page - 1) })} className="rounded-sm border border-[var(--line)] px-5 py-3 font-semibold transition-colors hover:border-[var(--ink)]">Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={url({ ...active, page: String(page + 1) })} className="rounded-sm bg-[var(--ink)] px-5 py-3 font-semibold text-white transition-opacity hover:opacity-80">Next</Link>}
        </nav>
      )}
    </div>
  );
}
