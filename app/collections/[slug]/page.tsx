import { notFound } from "next/navigation";
import { Suspense } from "react";
import { pool } from "@/lib/db";
import { ProductListing, type Search } from "@/components/ProductListing";

async function CollectionContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);

  const result = await pool.query<{ name: string; description: string | null }>(
    `SELECT name, description FROM categories WHERE slug = $1 AND is_active = TRUE LIMIT 1`,
    [slug]
  );

  const category = result.rows[0];
  if (!category) notFound();

  return (
    <main className="min-h-screen bg-[var(--bg)]">
      <section className="container-store border-b border-[var(--line)] py-12 sm:py-16">
        <p className="store-eyebrow">W-STYLE / COLLECTION</p>
        <h1 className="mt-4 text-3xl font-black uppercase tracking-tight sm:text-5xl">
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            {category.description}
          </p>
        )}
      </section>
      <ProductListing slug={slug} search={search} showHeading={false} />
    </main>
  );
}

export default function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[var(--bg)]" aria-busy="true">
          <section className="container-store border-b border-[var(--line)] py-12 sm:py-16">
            <div className="h-3 w-36 animate-pulse rounded-sm bg-[var(--surface-soft)]" />
            <div className="mt-5 h-10 w-64 max-w-[70vw] animate-pulse rounded-sm bg-[var(--surface-soft)]" />
          </section>
          <div className="container-store grid grid-cols-2 gap-4 py-8 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="animate-pulse">
                <div className="aspect-[3/4] bg-[var(--surface-soft)]" />
                <div className="mt-3 h-3 w-3/4 bg-[var(--surface-soft)]" />
              </div>
            ))}
          </div>
        </main>
      }
    >
      <CollectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}