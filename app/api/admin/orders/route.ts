import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const updateStatusSchema = z.object({
  order_id: z.number().int().positive(),
  status: z.enum(["pending", "confirmed", "dispatched", "delivered", "cancelled"]),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });

  const res = await pool.query(
    `
    SELECT o.id, o.order_number, o.user_id, o.customer_name, o.phone, o.email,
           o.city, o.address, o.subtotal_pkr, o.shipping_pkr, o.total_pkr,
           o.payment_method, o.status, o.created_at,
           COALESCE(
             json_agg(
               json_build_object(
                 'title', oi.title_snapshot,
                 'sku', oi.sku_snapshot,
                 'size', oi.size_snapshot,
                 'color', oi.color_snapshot,
                 'qty', oi.quantity,
                 'price_pkr', oi.unit_price_pkr
               )
             ) FILTER (WHERE oi.id IS NOT NULL),
             '[]'::json
           ) AS items
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
    GROUP BY o.id
    ORDER BY o.created_at DESC
    LIMIT 200
    `
  );

  return NextResponse.json({ ok: true, orders: res.rows });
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

  const parsed = updateStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid order_id or status" }, { status: 400 });
  }

  const updated = await pool.query(
    `UPDATE orders SET status = $1 WHERE id = $2 RETURNING id, order_number, status`,
    [parsed.data.status, parsed.data.order_id]
  );

  if ((updated.rowCount ?? 0) === 0) {
    return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, order: updated.rows[0] });
}