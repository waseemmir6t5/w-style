import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2).max(140),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(6).max(500),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        variant_id: z.number().int().positive(),
        quantity: z.number().int().positive().max(25),
      })
    )
    .min(1),
});

const FREE_SHIPPING_THRESHOLD_PKR = 6000;
const SHIPPING_FEE_PKR = 250;

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const res = await pool.query(
    `
    SELECT id, order_number, customer_name, phone, email, city, address,
           subtotal_pkr, shipping_pkr, total_pkr, payment_method, status, created_at
    FROM orders
    WHERE user_id = $1
    ORDER BY created_at DESC
    `,
    [user.id]
  );

  return NextResponse.json({ ok: true, orders: res.rows });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please complete all required delivery fields and cart items." },
      { status: 400 }
    );
  }

  const sessionUser = await getSessionUser();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const mergedQty = new Map<number, number>();
    for (const item of parsed.data.items) {
      mergedQty.set(item.variant_id, (mergedQty.get(item.variant_id) || 0) + item.quantity);
    }

    const resolvedItems: Array<{
      variant_id: number;
      title: string;
      sku: string;
      size: string;
      color: string;
      quantity: number;
      unit_price_pkr: number;
    }> = [];

    let subtotalPkr = 0;

    for (const [variantId, qty] of mergedQty.entries()) {
      const vRes = await client.query<{
        variant_id: number;
        sku: string;
        size: string;
        color: string;
        stock_qty: number;
        title: string;
        price_pkr: number;
        is_active: boolean;
      }>(
        `
        SELECT pv.id AS variant_id, pv.sku, pv.size, pv.color, pv.stock_qty,
               p.title, p.price_pkr, p.is_active
        FROM product_variants pv
        JOIN products p ON p.id = pv.product_id
        WHERE pv.id = $1
        FOR UPDATE
        `,
        [variantId]
      );

      const v = vRes.rows[0];
      if (!v || !v.is_active) {
        await client.query("ROLLBACK");
        return NextResponse.json({ ok: false, error: "One of the items is unavailable." }, { status: 400 });
      }
      if (v.stock_qty < qty) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { ok: false, error: `Insufficient stock for ${v.title} (${v.sku}). Available: ${v.stock_qty}` },
          { status: 409 }
        );
      }

      await client.query(
        `UPDATE product_variants SET stock_qty = stock_qty - $1 WHERE id = $2`,
        [qty, variantId]
      );

      subtotalPkr += v.price_pkr * qty;
      resolvedItems.push({
        variant_id: v.variant_id,
        title: v.title,
        sku: v.sku,
        size: v.size,
        color: v.color,
        quantity: qty,
        unit_price_pkr: v.price_pkr,
      });
    }

    const shippingPkr = subtotalPkr >= FREE_SHIPPING_THRESHOLD_PKR ? 0 : SHIPPING_FEE_PKR;
    const totalPkr = subtotalPkr + shippingPkr;
    const suffix = crypto.randomInt(100000, 999999);
    const orderNumber = `WS-${suffix}`;

    const orderRes = await client.query<{
      id: number;
      order_number: string;
      customer_name: string;
      city: string;
      subtotal_pkr: number;
      shipping_pkr: number;
      total_pkr: number;
      payment_method: string;
      status: string;
      created_at: string;
    }>(
      `
      INSERT INTO orders (
        order_number, user_id, customer_name, phone, email, city, address, notes,
        subtotal_pkr, shipping_pkr, total_pkr, payment_method, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'COD', 'pending')
      RETURNING id, order_number, customer_name, city, subtotal_pkr, shipping_pkr, total_pkr, payment_method, status, created_at
      `,
      [
        orderNumber,
        sessionUser?.id ?? null,
        parsed.data.customer_name,
        parsed.data.phone,
        parsed.data.email || sessionUser?.email || null,
        parsed.data.city,
        parsed.data.address,
        parsed.data.notes || null,
        subtotalPkr,
        shippingPkr,
        totalPkr,
      ]
    );

    const order = orderRes.rows[0];

    for (const line of resolvedItems) {
      await client.query(
        `
        INSERT INTO order_items (
          order_id, variant_id, title_snapshot, sku_snapshot, size_snapshot, color_snapshot, quantity, unit_price_pkr
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `,
        [
          order.id,
          line.variant_id,
          line.title,
          line.sku,
          line.size,
          line.color,
          line.quantity,
          line.unit_price_pkr,
        ]
      );
    }

    await client.query("COMMIT");

    return NextResponse.json(
      { ok: true, order, items: resolvedItems },
      { status: 201 }
    );
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Order creation failed:", err);
    return NextResponse.json({ ok: false, error: "Could not place COD order." }, { status: 500 });
  } finally {
    client.release();
  }
}