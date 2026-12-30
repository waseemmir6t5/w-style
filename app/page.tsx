import Link from "next/link";
import { pool } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import type { Category, Product } from "@/types/store";

// Banner photo ho to path likhein: "/images/banners/hero.jpg"
const HERO_IMAGE = "";

export default async function HomePage() {
  const [catsRes, prodsRes] = await Promise.all([
    pool.query<Category>(`SELECT * FROM categories ORDER BY sort_order ASC, id ASC`),
    pool.query<Product>(`
      SELECT p.*, c.slug AS category_slug, c.name AS category_name,
        COALESCE(
          (SELECT pi.url FROM product_images pi
           WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC LIMIT 1),
          c.image_url, '/images/suit-dusty-blue.svg'
        ) AS image_url
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.is_active = TRUE
      ORDER BY p.is_featured DESC, p.id ASC
      LIMIT 8
    `),
  ]);

  const categories = catsRes.rows;
  const products = prodsRes.rows;
  const heroImage = HERO_IMAGE || products[0]?.image_url || "/images/suit-dusty-blue.svg";

  return (
    <div className="bg-white text-[#111315]">
      <section className="grid bg-[#111315] text-white lg:grid-cols-2">
        <div className="flex flex-col items-start justify-center px-6 py-16 sm:px-12 lg:px-20">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/70">New Season</p>
          <h1 className="mt-5 text-5xl font-black uppercase leading-[0.95] sm:text-7xl">
            Everyday wear. <span className="block">Elevated.</span>
          </h1>
          <p className="mt-6 max-w-md text-sm leading-7 text-white/75">
            Modern Pakistani menswear made for comfort and confidence.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/products" className="bg-white px-8 py-4 text-xs font-bold uppercase tracking-widest text-black">
              Shop All
            </Link>
            <Link href="/collections/shalwar-kameez" className="border border-white px-8 py-4 text-xs font-bold uppercase tracking-widest">
              Shalwar Kameez
            </Link>
          </div>
        </div>
        <div className="h-[420px] bg-[#f1f1ee] lg:h-[620px]">
          <img src={heroImage} alt="W-Style menswear" className="h-full w-full object-cover" />
        </div>
      </section>

      <section className="border-b border-[#e5e5e0] bg-[#f7f7f5] px-4 py-5 text-center text-xs font-bold uppercase tracking-widest">
        Cash on Delivery · Nationwide Delivery · Order Tracking
      </section>

      <section className="container-store py-16">
        <h2 className="mb-8 text-center text-3xl font-black uppercase">Shop by Category</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {categories.map((cat) => (
            <Link key={cat.id} href={`/collections/${cat.slug}`} className="group block">
              <div className="aspect-[4/5] overflow-hidden bg-[#f1f1ee]">
                {cat.image_url && (
                  <img src={cat.image_url} alt={cat.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                )}
              </div>
              <h3 className="mt-4 text-lg font-bold uppercase">{cat.name}</h3>
              <span className="text-xs font-semibold underline underline-offset-4">Shop now</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-store pb-16">
        <div className="mb-8 flex items-end justify-between border-t border-[#e5e5e0] pt-12">
          <h2 className="text-3xl font-black uppercase">Best Sellers</h2>
          <Link href="/products" className="text-xs font-bold uppercase underline underline-offset-4">View all</Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="bg-[#b4122e] px-6 py-20 text-center text-white">
        <h2 className="text-4xl font-black uppercase sm:text-5xl">Less, but better.</h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-white/85">
          Build your wardrobe around pieces you reach for every day.
        </p>
        <Link href="/products" className="mt-8 inline-block bg-white px-8 py-4 text-xs font-bold uppercase tracking-widest text-black">
          Discover W-Style
        </Link>
      </section>
    </div>
  );
}