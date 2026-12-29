import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const updateStockSchema = z.object({
  variant_id: z.number().int().positive(),
  stock_qty: z.number().int().min(0).max(100000),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });

  const res = await pool.query(
    `
    SELECT pv.id AS variant_id, pv.sku, pv.size, pv.color, pv.color_hex, pv.stock_qty,
           p.id AS product_id, p.slug, p.title, p.price_pkr, p.is_active,
           c.name AS category_name
    FROM product_variants pv
    JOIN products p ON p.id = pv.product_id
    LEFT JOIN categories c ON c.id = p.category_id
    ORDER BY p.title ASC, pv.sku ASC
    `
  );

  return NextResponse.json({ ok: true, variants: res.rows });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateStockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid variant_id or stock_qty" }, { status: 400 });
  }

  const updated = await pool.query(
    `UPDATE product_variants SET stock_qty = $1 WHERE id = $2 RETURNING id AS variant_id, sku, stock_qty`,
    [parsed.data.stock_qty, parsed.data.variant_id]
  );

  if ((updated.rowCount ?? 0) === 0) {
    return NextResponse.json({ ok: false, error: "Variant not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, variant: updated.rows[0] });
}