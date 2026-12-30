
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import type { Product, ProductImage, ProductVariant } from "@/types/store";
import { ProductDetailClient } from "@/components/ProductDetailClient";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

async function getProduct(slug: string): Promise<Product | null> {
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

  return prodRes.rows[0] ?? null;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return {
      title: "Product Not Found",
      description: "This product is currently unavailable at W-Style.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const description =
    product.description?.trim().slice(0, 160) ||
    `Discover ${product.title} at W-Style. Shop modern menswear with Cash on Delivery across Pakistan.`;

  return {
    title: product.title,
    description,
    openGraph: {
      type: "website",
      title: `${product.title} | W-Style`,
      description,
      siteName: "W-Style",
      locale: "en_PK",
      ...(product.image_url
        ? {
            images: [
              {
                url: product.image_url,
                alt: product.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: product.image_url ? "summary_large_image" : "summary",
      title: `${product.title} | W-Style`,
      description,
      ...(product.image_url
        ? {
            images: [product.image_url],
          }
        : {}),
    },
  };
}

async function ProductDetailContent({
  params,
}: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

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
}: ProductPageProps) {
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
