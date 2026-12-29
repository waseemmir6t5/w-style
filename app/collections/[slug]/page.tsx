import Link from "next/link";
import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import type { Category, Product } from "@/types/store";

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string }>;
}) {
  const { slug } = await params;
  const { sort = "featured" } = await searchParams;

  let category: Category | null = null;
  if (slug !== "all") {
    const catRes = await pool.query<Category>(`SELECT * FROM categories WHERE slug = $1 LIMIT 1`, [slug]);
    category = catRes.rows[0] ?? null;
    if (!category) notFound();
  }

  let orderBy = "p.is_featured DESC, p.id ASC";
  if (sort === "price_asc") orderBy = "p.price_pkr ASC";
  else if (sort === "price_desc") orderBy = "p.price_pkr DESC";

  const prodsRes = category
    ? await pool.query<Product>(
        `
        SELECT p.*, c.slug AS category_slug, c.name AS category_name,
          COALESCE(
            (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC LIMIT 1),
            c.image_url, '/images/suit-dusty-blue.svg'
          ) AS image_url
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.is_active = TRUE AND c.slug = $1
        ORDER BY ${orderBy}
        `,
        [category.slug]
      )
    : await pool.query<Product>(
        `
        SELECT p.*, c.slug AS category_slug, c.name AS category_name,
          COALESCE(
            (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC LIMIT 1),
            c.image_url, '/images/suit-dusty-blue.svg'
          ) AS image_url
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.is_active = TRUE
        ORDER BY ${orderBy}
        `
      );

  return (
    <div className="container-store py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e5e5e0] pb-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#5b6168]">Collection</p>
          <h1 className="text-3xl font-bold tracking-tight mt-1">
            {category ? category.name : "All Menswear"}
          </h1>
          {category?.description && (
            <p className="text-sm text-[#5b6168] mt-1">{category.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Link href={`/collections/${slug}?sort=featured`} className="btn-secondary py-1.5 px-3">
            Featured
          </Link>
          <Link href={`/collections/${slug}?sort=price_asc`} className="btn-secondary py-1.5 px-3">
            Price: Low-High
          </Link>
          <Link href={`/collections/${slug}?sort=price_desc`} className="btn-secondary py-1.5 px-3">
            Price: High-Low
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {prodsRes.rows.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}