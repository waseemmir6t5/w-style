import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const collection = (searchParams.get("collection") || "").trim().toLowerCase();
  const q = (searchParams.get("q") || "").trim();
  const sort = (searchParams.get("sort") || "featured").trim().toLowerCase();

  const where: string[] = [
    "p.is_active = TRUE",
    "(p.category_id IS NULL OR c.is_active = TRUE)",
  ];
  const params: unknown[] = [];

  if (collection && collection !== "all" && collection !== "featured") {
    params.push(collection);
    where.push(`c.slug = $${params.length}`);
  }

  if (q) {
    params.push(`%${q}%`);
    const idx = params.length;
    where.push(`(p.title ILIKE $${idx} OR COALESCE(p.subtitle, '') ILIKE $${idx} OR COALESCE(c.name, '') ILIKE $${idx})`);
  }

  let orderBy = "p.is_featured DESC, p.id DESC";
  if (sort === "price_asc") orderBy = "p.price_pkr ASC, p.id ASC";
  else if (sort === "price_desc") orderBy = "p.price_pkr DESC, p.id DESC";
  else if (sort === "newest") orderBy = "p.created_at DESC, p.id DESC";

  const sql = `
    SELECT
      p.id, p.category_id, c.slug AS category_slug, c.name AS category_name,
      p.slug, p.title, p.subtitle, p.description, p.fabric_info, p.care_info,
      p.price_pkr, p.compare_at_pkr, p.badge, p.is_featured, p.is_active,
      COALESCE(
        (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1),
        c.image_url,
        '/images/suit-dusty-blue.svg'
      ) AS image_url
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE ${where.join(" AND ")}
    ORDER BY ${orderBy}
  `;

  const res = await pool.query(sql, params);
  return NextResponse.json({ ok: true, products: res.rows });
}
