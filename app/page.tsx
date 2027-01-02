import Link from "next/link";
import Image from "next/image";
import { pool } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import { StorefrontCampaign } from "@/components/StorefrontCampaign";
import type { Product } from "@/types/store";

const HERO = "/images/photos/front%20page%20image.jpeg";
const BANNER_1 = "";
const BANNER_2 = "";

type ProductRow = Product & { rn: string };
type CategoryTile = {
  id: number;
  category_slug: string;
  category_name: string;
  image_url: string;
};

export default async function HomePage() {
  const [productsResult, categoriesResult] = await Promise.all([
    pool.query<ProductRow>(`
      SELECT * FROM (
        SELECT p.*, c.slug AS category_slug, c.name AS category_name,
          c.sort_order AS cat_order,
          COALESCE(i.url, c.image_url, '/images/suit-dusty-blue.svg') AS image_url,
          ROW_NUMBER() OVER (PARTITION BY c.id ORDER BY p.id) AS rn
        FROM products p
        JOIN categories c ON c.id = p.category_id
        LEFT JOIN LATERAL (
          SELECT pi.url
          FROM product_images pi
          WHERE pi.product_id = p.id
          ORDER BY pi.sort_order ASC, pi.id ASC
          LIMIT 1
        ) i ON TRUE
        WHERE p.is_active = TRUE AND c.is_active = TRUE
      ) t WHERE rn <= 4 ORDER BY rn, cat_order`),
    pool.query<CategoryTile>(`
      SELECT c.id, c.slug AS category_slug, c.name AS category_name,
        COALESCE(
          (
            SELECT pi.url
            FROM products p
            JOIN product_images pi ON pi.product_id = p.id
            WHERE p.category_id = c.id AND p.is_active = TRUE
            ORDER BY p.is_featured DESC, p.id DESC, pi.sort_order ASC, pi.id ASC
            LIMIT 1
          ),
          c.image_url,
          '/images/suit-dusty-blue.svg'
        ) AS image_url
      FROM categories c
      WHERE c.is_active = TRUE
      ORDER BY c.sort_order ASC, c.name ASC`),
  ]);

  const tiles = categoriesResult.rows;
  const rest = productsResult.rows;
  const photo = (slug: string) => tiles.find((t) => t.category_slug === slug)?.image_url ?? tiles[0]?.image_url;
  const banners = [
    { title: "Winter Jackets", href: "/collections/jackets", img: BANNER_1 || photo("jackets") },
    { title: "Denim Edit", href: "/collections/jeans", img: BANNER_2 || photo("jeans") },
  ];

  return (
    <main className="overflow-hidden bg-[var(--bg)] text-[var(--ink)]">

      <section className="py-0 sm:container-store sm:py-5">
        <div className="relative isolate min-h-[500px] overflow-hidden bg-[var(--surface)] shadow-[var(--shadow-soft)] sm:min-h-[720px] sm:rounded-[24px] sm:border sm:border-[var(--line)]">
          <Image
            src={HERO}
            alt="W-Style menswear campaign featuring a seated model"
            fill
            preload
            fetchPriority="high"
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="home-hero-image object-contain object-top sm:object-cover"
          />
          <div aria-hidden="true" className="home-hero-overlay absolute inset-0 hidden sm:block" />
          <div className="relative z-10 flex min-h-[500px] items-end justify-center p-4 sm:min-h-[720px] sm:justify-end sm:p-8 lg:p-12">
            <div className="home-hero-copy backdrop-blur-[14px] backdrop-saturate-[130%] motion-reduce:backdrop-blur-none w-full max-w-[460px] rounded-[20px] border p-4 sm:p-5">
              <p className="home-hero-chip backdrop-blur-[12px] backdrop-saturate-[130%] motion-reduce:backdrop-blur-none mb-2 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-[8px] font-bold uppercase tracking-[0.16em] text-[var(--ink)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                New collection / Everyday menswear
              </p>

              <h1 className="text-[clamp(1.65rem,5vw,2rem)] font-normal leading-[1] tracking-tight text-[var(--ink)] sm:text-[2rem]">
                Wear confidence,
                {" "}
                <span className="inline italic text-[var(--accent)]">own every moment.</span>
              </h1>

              <p className="home-hero-subtitle mt-1 text-xs leading-5 text-[var(--ink)]">
                Thoughtful menswear for every day.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Link
                  href="/products"
                  className="group liquid-control inline-flex min-h-11 items-center gap-3 rounded-full bg-[var(--ink)] px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--button-text)] shadow-[0_8px_20px_rgba(30,28,26,0.16)] transition-colors duration-300 hover:bg-[var(--accent-hover)]"
                >
                  Shop now
                  <span className="text-lg transition-transform duration-300 group-hover:translate-x-1">↗</span>
                </Link>
                <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--ink)]">
                  Cash on Delivery / Pakistan
                </span>
              </div>
            </div>
          </div>
          <span className="absolute right-4 top-4 rounded-full border border-[var(--line)] bg-[var(--surface-elevated)]/90 px-3 py-1.5 text-[8px] font-bold uppercase tracking-[0.16em] text-[var(--ink)] shadow-lg backdrop-blur-xl sm:right-5 sm:top-5">
            W-STYLE / NEW SEASON
          </span>
        </div>
      </section>

      <StorefrontCampaign />

      {/* BRAND STATEMENT */}
      <section className="container-store py-16 text-center sm:py-24">
        <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-[var(--accent)]">
          Beyond the ordinary
        </p>
        <h2 className="mx-auto mt-5 max-w-3xl text-3xl font-normal leading-tight tracking-tight sm:text-5xl">
          Confidence is not worn.
          <span className="block text-[var(--accent)]">It is lived.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[var(--muted)]">
          Explore everyday essentials and statement pieces designed to make
          every moment count.
        </p>
      </section>

      {/* TRENDING PRODUCTS */}
      <section className="container-store pb-16 sm:pb-24">
        <div className="mb-8 flex items-end justify-between border-b border-[var(--line)] pb-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">
              The current selection
            </p>
            <h2 className="mt-2 text-3xl font-normal tracking-tight sm:text-4xl">
              Trending now
            </h2>
          </div>
          <Link href="/products" className="text-[10px] font-bold uppercase tracking-widest underline underline-offset-4 transition-colors hover:text-[var(--accent)]">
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
            className="group w-3d-card relative block min-h-[380px] overflow-hidden bg-[var(--surface-soft)] sm:min-h-[500px]"
          >
            {b.img && (
              <img
                src={b.img}
                alt={b.title}
                loading="lazy"
                width={1000}
                height={700}
                decoding="async"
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
              <span className="mt-6 inline-flex border-b border-white pb-2 text-[10px] font-bold uppercase tracking-[0.2em] transition-all group-hover:border-[var(--accent-warm)]">
                Discover collection ↗
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* CATEGORY DISCOVERY */}
      <section className="container-store py-16 sm:py-24">
        <div className="mb-9 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--accent)]">
            Find your style
          </p>
          <h2 className="mt-3 text-3xl font-normal tracking-tight sm:text-4xl">
            Shop by category
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {tiles.map((t) => (
            <Link
              key={t.id}
              href={"/collections/" + t.category_slug}
              className="group liquid-control w-3d-card"
            >
              <div className="w-image-reveal relative aspect-[4/5] overflow-hidden bg-[var(--surface-soft)]">
                <img
                  src={t.image_url}
                  alt={t.category_name ?? "W-Style collection"}
                  loading="lazy"
                  width={600}
                  height={750}
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent opacity-80" />
                <div className="absolute inset-x-0 bottom-4 flex justify-center px-2">
                  <span className="category-glass-pill">
                    <span className="text-sm font-semibold tracking-wide sm:text-base">
                      {t.category_name}
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/85">
                      Explore ↗
                    </span>
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="bg-[var(--surface)] py-16 sm:py-24">
        <div className="container-store">
          <div className="mb-8 flex items-end justify-between border-b border-[var(--line-strong)] pb-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">
                Fresh from W-Style
              </p>
              <h2 className="mt-2 text-3xl font-normal tracking-tight sm:text-4xl">
                New arrivals
              </h2>
            </div>
            <Link href="/products" className="text-[10px] font-bold uppercase tracking-widest underline underline-offset-4 transition-colors hover:text-[var(--accent)]">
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
        <div className="grid gap-8 border-y border-[var(--line)] py-8 text-center sm:grid-cols-3">
          <div>
            <p className="text-xs font-black uppercase tracking-widest">Cash on Delivery</p>
            <p className="mt-2 text-xs text-[var(--muted)]">Pay when your order arrives.</p>
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest">Made for Everyday</p>
            <p className="mt-2 text-xs text-[var(--muted)]">Menswear for every occasion.</p>
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest">Pakistan Wide</p>
            <p className="mt-2 text-xs text-[var(--muted)]">Shop online from across Pakistan.</p>
          </div>
        </div>
      </section>

    </main>
  );
}


