import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import type { Product, ProductImage, ProductVariant } from "@/types/store";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const result = await pool.query<Product>(
    `SELECT p.id, p.category_id, c.slug AS category_slug,
      c.name AS category_name, p.slug, p.title, p.subtitle,
      p.description, p.fabric_info, p.care_info, p.price_pkr,
      p.compare_at_pkr, p.badge, p.is_featured, p.is_active,
      COALESCE(
        (SELECT pi.url FROM product_images pi
         WHERE pi.product_id = p.id ORDER BY pi.sort_order, pi.id LIMIT 1),
        c.image_url, '/images/suit-dusty-blue.svg'
      ) AS image_url
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.slug = $1 AND p.is_active = TRUE LIMIT 1`,
    [slug]
  );

  const product = result.rows[0];
  if (!product) notFound();

  const [images, variants] = await Promise.all([
    pool.query<ProductImage>(
      `SELECT id, product_id, url, alt_text, sort_order
       FROM product_images WHERE product_id = $1 ORDER BY sort_order, id`,
      [product.id]
    ),
    pool.query<ProductVariant>(
      `SELECT id, product_id, sku, size, color, color_hex, stock_qty
       FROM product_variants WHERE product_id = $1 ORDER BY id`,
      [product.id]
    ),
  ]);

  return (
    <ProductDetailClient
      key={[
        product.id,
        product.slug,
        product.title,
        product.price_pkr,
        product.image_url,
        images.rows.map((image) => `${image.id}:${image.url}`).join(","),
        variants.rows.map((variant) => `${variant.id}:${variant.stock_qty}`).join(","),
      ].join("|")}
      product={product}
      images={images.rows}
      variants={variants.rows}
    />
  );
}