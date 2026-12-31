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
    <main className="overflow-hidden bg-[#F4F0E8] text-[#171717]">

      {/* PREMIUM EDITORIAL HERO */}
      <section className="px-3 pt-3 sm:px-5">
        <div className="w-image-reveal relative min-h-[570px] overflow-hidden bg-[#171717] sm:min-h-[650px] lg:min-h-[720px]">
          <img
            src={HERO || photo("shalwar-kameez")}
            alt="W-Style men's collection"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/10" />

          <div className="relative flex min-h-[570px] max-w-3xl flex-col justify-end px-6 pb-12 pt-24 text-white sm:min-h-[650px] sm:px-12 sm:pb-16 lg:min-h-[720px] lg:px-20">
            <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.4em] text-[#E9C9C4] sm:text-xs">
              W-STYLE / THE NEW MENSWEAR STANDARD
            </p>

            <h1 className="max-w-3xl text-5xl font-black uppercase leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
              Wear your
              <span className="block text-[#DCA5A5]">confidence.</span>
            </h1>

            <p className="mt-6 max-w-md text-sm leading-7 text-white/80 sm:text-base">
              Modern menswear. Timeless confidence. Discover styles made for
              the way you move.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/products"
                className="group inline-flex items-center gap-5 bg-[#A52B32] px-8 py-4 text-[11px] font-bold uppercase tracking-[0.18em] text-white transition-all duration-300 hover:bg-white hover:text-[#171717]"
              >
                Explore collection
                <span className="text-lg transition-transform duration-300 group-hover:translate-x-1">↗</span>
              </Link>

              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70">
                Cash on Delivery / Pakistan
              </span>
            </div>
          </div>

          <div className="absolute right-6 top-7 hidden text-right text-[10px] font-semibold uppercase tracking-[0.25em] text-white/80 sm:block">
            EST. W-STYLE
            <span className="mt-1 block text-white/50">Designed for him</span>
          </div>
        </div>
      </section>

      {/* BRAND STATEMENT */}
      <section className="container-store py-16 text-center sm:py-24">
        <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-[#A52B32]">
          Beyond the ordinary
        </p>
        <h2 className="mx-auto mt-5 max-w-3xl text-3xl font-black uppercase leading-tight tracking-tight sm:text-5xl">
          Confidence is not worn.
          <span className="block text-[#A52B32]">It is lived.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#6A655E]">
          Explore everyday essentials and statement pieces designed to make
          every moment count.
        </p>
      </section>

      {/* TRENDING PRODUCTS */}
      <section className="container-store pb-16 sm:pb-24">
        <div className="mb-8 flex items-end justify-between border-b border-[#DDD7CC] pb-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#A52B32]">
              The current selection
            </p>
            <h2 className="mt-2 text-3xl font-black uppercase tracking-tight sm:text-4xl">
              Trending now
            </h2>
          </div>
          <Link href="/products" className="text-[10px] font-bold uppercase tracking-widest underline underline-offset-4 transition-colors hover:text-[#A52B32]">
            View all
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-5">
          {rest.slice(0, 5).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* EDITORIAL CAMPAIGN BANNERS */}
      <section className="container-store grid gap-5 sm:grid-cols-2">
        {banners.map((b, index) => (
          <Link
            key={b.href}
            href={b.href}
            className="group w-3d-card relative block min-h-[380px] overflow-hidden bg-[#E9E5DC] sm:min-h-[500px]"
          >
            {b.img && (
              <img
                src={b.img}
                alt={b.title}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-7 text-white sm:p-10">
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/75">
                {index === 0 ? "Built for the season" : "The everyday essential"}
              </p>
              <h3 className="mt-3 text-3xl font-black uppercase sm:text-4xl">
                {b.title}
              </h3>
              <span className="mt-6 inline-flex border-b border-white pb-2 text-[10px] font-bold uppercase tracking-[0.2em] transition-all group-hover:border-[#DCA5A5]">
                Discover collection ↗
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* CATEGORY DISCOVERY */}
      <section className="container-store py-16 sm:py-24">
        <div className="mb-9 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#A52B32]">
            Find your style
          </p>
          <h2 className="mt-3 text-3xl font-black uppercase tracking-tight sm:text-4xl">
            Shop by category
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {tiles.map((t) => (
            <Link
              key={t.id}
              href={"/collections/" + t.category_slug}
              className="group w-3d-card"
            >
              <div className="w-image-reveal relative aspect-[4/5] overflow-hidden bg-[#E9E5DC]">
                <img
                  src={t.image_url}
                  alt={t.category_name ?? "W-Style collection"}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent opacity-80" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <h3 className="text-sm font-black uppercase tracking-wide sm:text-base">
                    {t.category_name}
                  </h3>
                  <span className="mt-2 block text-[9px] font-bold uppercase tracking-[0.2em] text-white/80">
                    Explore ↗
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="bg-[#E9E5DC] py-16 sm:py-24">
        <div className="container-store">
          <div className="mb-8 flex items-end justify-between border-b border-[#CFC7BA] pb-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#A52B32]">
                Fresh from W-Style
              </p>
              <h2 className="mt-2 text-3xl font-black uppercase tracking-tight sm:text-4xl">
                New arrivals
              </h2>
            </div>
            <Link href="/products" className="text-[10px] font-bold uppercase tracking-widest underline underline-offset-4 transition-colors hover:text-[#A52B32]">
              View all
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-5">
            {rest.slice(5, 15).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* COD TRUST STRIP */}
      <section className="container-store py-12 sm:py-16">
        <div className="grid gap-8 border-y border-[#DDD7CC] py-8 text-center sm:grid-cols-3">
          <div>
            <p className="text-xs font-black uppercase tracking-widest">Cash on Delivery</p>
            <p className="mt-2 text-xs text-[#6A655E]">Pay when your order arrives.</p>
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest">Made for Everyday</p>
            <p className="mt-2 text-xs text-[#6A655E]">Menswear for every occasion.</p>
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest">Pakistan Wide</p>
            <p className="mt-2 text-xs text-[#6A655E]">Shop online from across Pakistan.</p>
          </div>
        </div>
      </section>

    </main>
  );
}


