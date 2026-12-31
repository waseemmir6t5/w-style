import Link from "next/link";
import { pool } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/types/store";

type Row = Product & { rn: string };

export default async function HomePage() {
  const { rows } = await pool.query<Row>(`
    SELECT * FROM (
      SELECT p.*, c.slug AS category_slug, c.name AS category_name, c.sort_order AS cat_order, i.url AS image_url,
        ROW_NUMBER() OVER (PARTITION BY c.id ORDER BY p.id) AS rn
      FROM products p
      JOIN categories c ON c.id = p.category_id
      JOIN product_images i ON i.product_id = p.id AND i.url LIKE '/images/photos/%'
      WHERE p.is_active = TRUE
    ) t WHERE rn <= 3 ORDER BY rn, cat_order`);

  const tiles = rows.filter((r) => Number(r.rn) === 1);
  const arrivals = rows.filter((r) => Number(r.rn) > 1).slice(0, 8);
  const hero = [tiles.find((t) => t.category_slug === "shirts"), tiles.find((t) => t.category_slug === "jackets")];

  return (
    <div className="bg-white text-[#14213d]">
      <section className="grid bg-[#f3ece2] lg:grid-cols-2">
        <div className="flex flex-col items-start justify-center px-6 py-14 sm:px-12 lg:px-20">
          <p className="rounded-full bg-[#7a1f2b] px-4 py-1 text-xs font-bold uppercase text-white">New Season</p>
          <h1 className="mt-5 text-5xl font-black uppercase leading-none sm:text-7xl">
            Wear your <span className="block text-[#7a1f2b]">confidence.</span>
          </h1>
          <p className="mt-5 max-w-md text-base">Everyday menswear for Pakistan. Cash on Delivery.</p>
          <Link href="/products" className="mt-8 rounded-full bg-[#14213d] px-10 py-4 text-xs font-bold uppercase text-white">Shop All</Link>
        </div>
        <div className="grid h-[420px] grid-cols-2 gap-3 p-3 lg:h-[600px]">
          {hero.map((item) => item && (
            <Link key={item.id} href={"/collections/" + item.category_slug} className="overflow-hidden rounded-3xl">
              <img src={item.image_url} alt={item.category_name || ""} className="h-full w-full object-cover" />
            </Link>
          ))}
        </div>
      </section>

      <p className="bg-[#7a1f2b] px-4 py-4 text-center text-xs font-bold uppercase tracking-widest text-white">
        Cash on Delivery | Nationwide Delivery | Order Tracking
      </p>

      <section className="container-store py-14">
        <h2 className="mb-8 text-center text-3xl font-black uppercase">Shop by Category</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {tiles.map((t) => (
            <Link key={t.id} href={"/collections/" + t.category_slug} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl">
              <img src={t.image_url} alt={t.category_name || ""} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute inset-x-3 bottom-3 rounded-full bg-white py-3 text-center text-xs font-bold uppercase">{t.category_name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-store pb-16">
        <h2 className="mb-8 text-3xl font-black uppercase">New Arrivals</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {arrivals.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
