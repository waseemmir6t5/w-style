import Link from "next/link";
import { pool } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import type { Category, Product } from "@/types/store";

export default async function HomePage() {
  const [catsRes, prodsRes] = await Promise.all([
    pool.query<Category>(`SELECT * FROM categories ORDER BY sort_order ASC, id ASC`),
    pool.query<Product>(`
      SELECT
        p.id, p.category_id, c.slug AS category_slug, c.name AS category_name,
        p.slug, p.title, p.subtitle, p.description, p.fabric_info, p.care_info,
        p.price_pkr, p.compare_at_pkr, p.badge, p.is_featured, p.is_active,
        COALESCE(
          (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC LIMIT 1),
          c.image_url,
          '/images/suit-dusty-blue.svg'
        ) AS image_url
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.is_active = TRUE
      ORDER BY p.is_featured DESC, p.id ASC
      LIMIT 6
    `),
  ]);

  const categories = catsRes.rows;
  const products = prodsRes.rows;

  return (
    <div className="space-y-16">
      <section className="bg-[#f7f7f5] border-b border-[#e5e5e0]">
        <div className="container-store py-16 md:py-24 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#5b6168]">
              Pakistan Menswear Edit
            </p>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-[1.08]">
              Structured drape. Zero fuss COD delivery.
            </h1>
            <p className="text-sm md:text-base text-[#5b6168] max-w-lg leading-relaxed">
              Wash-and-wear shalwar kameez, crisp cotton-twill shirts, and tapered chinos priced in PKR
              with live variant stock and nationwide Cash on Delivery.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/collections/shalwar-kameez" className="btn-primary">
                Shop Shalwar Kameez
              </Link>
              <Link href="/track-order" className="btn-secondary">
                Track Existing Order
              </Link>
            </div>
          </div>
          <div className="aspect-[4/3] bg-white border border-[#e5e5e0] overflow-hidden">
            <img
              src="/images/suit-dusty-blue.svg"
              alt="W-Style Dusty Blue Wash & Wear Suit"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="container-store space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Shop by Category</h2>
            <p className="text-sm text-[#5b6168]">Core silhouettes stocked in PKR.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/collections/${cat.slug}`}
              className="border border-[#e5e5e0] bg-[#f7f7f5] p-5 flex items-center justify-between gap-4 hover:border-[#111315]"
            >
              <div>
                <h3 className="font-semibold text-base">{cat.name}</h3>
                <p className="text-xs text-[#5b6168] mt-1">{cat.description}</p>
              </div>
              <span className="text-xs font-semibold uppercase tracking-wide">View -&gt;</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-store space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Featured Drops</h2>
            <p className="text-sm text-[#5b6168]">Live inventory synced with PostgreSQL.</p>
          </div>
          <Link href="/collections/shirts" className="text-xs font-semibold underline">
            Browse All
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}