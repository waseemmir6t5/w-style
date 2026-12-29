import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const normalized = orderNumber.trim().toUpperCase();

  const orderRes = await pool.query(
    `
    SELECT id, order_number, customer_name, city, subtotal_pkr, shipping_pkr,
           total_pkr, payment_method, status, created_at
    FROM orders
    WHERE UPPER(order_number) = $1
    LIMIT 1
    `,
    [normalized]
  );

  const order = orderRes.rows[0];
  if (!order) {
    return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
  }

  const itemsRes = await pool.query(
    `
    SELECT title_snapshot, sku_snapshot, size_snapshot, color_snapshot, quantity, unit_price_pkr
    FROM order_items
    WHERE order_id = $1
    ORDER BY id ASC
    `,
    [order.id]
  );

  return NextResponse.json({ ok: true, order, items: itemsRes.rows });
}