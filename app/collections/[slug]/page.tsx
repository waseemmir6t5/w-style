import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { CatalogShell } from "@/components/CatalogShell";

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const result = await pool.query<{ name: string; description: string | null }>(
    `SELECT name, description FROM categories WHERE slug = $1 LIMIT 1`,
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
      <CatalogShell initialCategory={slug} />
    </main>
  );
}