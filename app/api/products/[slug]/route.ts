import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const prodRes = await pool.query(
    `
    SELECT
      p.id, p.category_id, c.slug AS category_slug, c.name AS category_name,
      p.slug, p.title, p.subtitle, p.description, p.fabric_info, p.care_info,
      p.price_pkr, p.compare_at_pkr, p.badge, p.is_featured, p.is_active
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.slug = $1
      AND p.is_active = TRUE
      AND (p.category_id IS NULL OR c.is_active = TRUE)
    LIMIT 1
    `,
    [slug]
  );

  const product = prodRes.rows[0];
  if (!product) {
    return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
  }

  const [imagesRes, variantsRes] = await Promise.all([
    pool.query(
      `SELECT id, product_id, url, alt_text, sort_order FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC, id ASC`,
      [product.id]
    ),
    pool.query(
      `SELECT id, product_id, sku, size, color, color_hex, stock_qty FROM product_variants WHERE product_id = $1 ORDER BY id ASC`,
      [product.id]
    ),
  ]);

  const fallbackImg = product.category_slug === "shirts"
    ? "/images/shirt-navy.svg"
    : product.category_slug === "trousers"
      ? "/images/trouser-beige.svg"
      : "/images/suit-dusty-blue.svg";

  return NextResponse.json({
    ok: true,
    product: {
      ...product,
      image_url: imagesRes.rows[0]?.url || fallbackImg,
      images: imagesRes.rows,
      variants: variantsRes.rows,
    },
  });
}
