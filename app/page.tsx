import Link from "next/link";
import { pool } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/types/store";

// Apni pasand ki photo lagane ke liye path likhein, maslan "/images/photos/jackets-3.jpg"
const HERO = "";
const BANNER_1 = "";
const BANNER_2 = "";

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
    ) t WHERE rn <= 4 ORDER BY rn, cat_order`);

  const tiles = rows.filter((r) => Number(r.rn) === 1);
  const rest = rows.filter((r) => Number(r.rn) > 1);
  const photo = (slug: string) => tiles.find((t) => t.category_slug === slug)?.image_url ?? tiles[0]?.image_url;
  const banners = [
    { title: "Winter Jackets", href: "/collections/jackets", img: BANNER_1 || photo("jackets") },
    { title: "Denim Edit", href: "/collections/jeans", img: BANNER_2 || photo("jeans") },
  ];

  return (
    <div className="bg-white text-[#123c32]">
      <section className="container-store pt-4">
        <div className="relative h-[440px] overflow-hidden rounded-3xl bg-[#f6f1e7] lg:h-[560px]">
          <img src={HERO || photo("shalwar-kameez")} alt="" className="h-full w-full object-cover object-top" />
          <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/50 bg-white/60 p-6 shadow-xl backdrop-blur-xl sm:bottom-10 sm:left-10 sm:right-auto sm:max-w-md">
            <p className="text-xs font-bold uppercase tracking-widest text-[#b4532a]">New Season</p>
            <h1 className="mt-2 text-4xl font-black uppercase leading-none sm:text-5xl">Wear your confidence.</h1>
            <p className="mt-3 text-sm">Everyday menswear with Cash on Delivery.</p>
            <Link href="/products" className="mt-5 inline-block rounded-full bg-[#123c32] px-8 py-3 text-xs font-bold uppercase text-white">Shop now</Link>
          </div>
        </div>
      </section>

      <section className="container-store py-12">
        <h2 className="mb-6 text-2xl font-black">Trending</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-5">
          {rest.slice(0, 5).map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="container-store grid gap-4 sm:grid-cols-2">
        {banners.map((b) => (
          <Link key={b.href} href={b.href} className="group relative block h-[420px] overflow-hidden rounded-3xl bg-[#f6f1e7]">
            <img src={b.img} alt={b.title} loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
            <span className="absolute inset-x-6 bottom-6 rounded-2xl border border-white/50 bg-white/60 p-4 text-center backdrop-blur-xl">
              <span className="block text-2xl font-black">{b.title}</span>
              <span className="text-xs font-bold uppercase underline">Shop now</span>
            </span>
          </Link>
        ))}
      </section>

      <section className="container-store py-12">
        <h2 className="mb-6 text-center text-2xl font-black">Shop by category</h2>
        <div className="flex gap-4 overflow-x-auto pb-2 lg:justify-center">
          {tiles.map((t) => (
            <Link key={t.id} href={"/collections/" + t.category_slug} className="w-32 shrink-0 text-center">
              <img src={t.image_url} alt="" loading="lazy" className="h-32 w-32 rounded-2xl object-cover" />
              <span className="mt-2 block text-sm font-bold">{t.category_name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-store pb-16">
        <h2 className="mb-6 text-2xl font-black">New Arrivals</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-5">
          {rest.slice(5, 15).map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
