import { Suspense } from "react";
import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import type { Product, ProductImage, ProductVariant } from "@/types/store";
import { ProductDetailClient } from "@/components/ProductDetailClient";

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const prodRes = await pool.query<Product>(
    `
    SELECT p.*, c.slug AS category_slug, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.slug = $1 AND p.is_active = TRUE
    LIMIT 1
    `,
    [slug]
  );

  const product = prodRes.rows[0];
  if (!product) {
    notFound();
  }

  const [imagesRes, variantsRes] = await Promise.all([
    pool.query<ProductImage>(
      `SELECT * FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC, id ASC`,
      [product.id]
    ),
    pool.query<ProductVariant>(
      `SELECT * FROM product_variants WHERE product_id = $1 ORDER BY id ASC`,
      [product.id]
    ),
  ]);

  return (
    <ProductDetailClient
      product={product}
      images={imagesRes.rows}
      variants={variantsRes.rows}
    />
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="container-store py-16">
          <div className="border border-[#e5e5e0] bg-[#f7f7f5] p-8 text-sm text-[#5b6168]">
            Loading product details...
          </div>
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}