import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";

const guestTrackingSchema = z.object({
  phone: z.string().trim().min(7).max(30),
});

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

async function findOrder(orderNumber: string) {
  const normalized = orderNumber.trim().toUpperCase();
  if (!normalized || normalized.length > 40) return null;

  const result = await pool.query<{
    id: number;
    user_id: number | null;
    phone: string;
    order_number: string;
    customer_name: string;
    city: string;
    subtotal_pkr: number;
    shipping_pkr: number;
    total_pkr: number;
    payment_method: string;
    payment_status: string;
    payment_reference: string | null;
    payment_account_title_snapshot: string | null;
    payment_account_identifier_snapshot: string | null;
    payment_instructions_snapshot: string | null;
    status: string;
    created_at: string;
  }>(
    `
    SELECT id, user_id, phone, order_number, customer_name, city, subtotal_pkr,
           shipping_pkr, total_pkr, payment_method, payment_status, payment_reference,
           payment_account_title_snapshot, payment_account_identifier_snapshot,
           payment_instructions_snapshot, status, created_at
    FROM orders
    WHERE UPPER(order_number) = $1
    LIMIT 1
    `,
    [normalized]
  );

  return result.rows[0] ?? null;
}

async function loadItems(orderId: number) {
  return pool.query(
    `
    SELECT title_snapshot, sku_snapshot, size_snapshot, color_snapshot, quantity, unit_price_pkr
    FROM order_items
    WHERE order_id = $1
    ORDER BY id ASC
    `,
    [orderId]
  );
}

function publicOrder(order: NonNullable<Awaited<ReturnType<typeof findOrder>>>) {
  return {
    order_number: order.order_number,
    customer_name: order.customer_name,
    city: order.city,
    subtotal_pkr: order.subtotal_pkr,
    shipping_pkr: order.shipping_pkr,
    total_pkr: order.total_pkr,
    payment_method: order.payment_method,
    payment_status: order.payment_status,
    payment_reference: order.payment_reference,
    payment_account_title_snapshot: order.payment_account_title_snapshot,
    payment_account_identifier_snapshot: order.payment_account_identifier_snapshot,
    payment_instructions_snapshot: order.payment_instructions_snapshot,
    status: order.status,
    created_at: order.created_at,
  };
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const user = await getSessionUser();
  if (!user) {
    return privateJson({ ok: false, error: "Unauthorized" }, 401);
  }

  const order = await findOrder(orderNumber);
  if (!order || order.user_id !== user.id) {
    return privateJson({ ok: false, error: "Order not found" }, 404);
  }

  const items = await loadItems(order.id);
  return privateJson({ ok: true, order: publicOrder(order), items: items.rows });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return privateJson({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const parsed = guestTrackingSchema.safeParse(body);
  if (!parsed.success) {
    return privateJson({ ok: false, error: "Order not found" }, 404);
  }

  const order = await findOrder(orderNumber);
  const suppliedPhone = parsed.data.phone.replace(/\D/g, "");
  const orderPhone = order?.phone.replace(/\D/g, "") ?? "";
  if (
    !order ||
    suppliedPhone.length < 7 ||
    orderPhone.length < 7 ||
    suppliedPhone !== orderPhone
  ) {
    return privateJson({ ok: false, error: "Order not found" }, 404);
  }

  const items = await loadItems(order.id);
  return privateJson({ ok: true, order: publicOrder(order), items: items.rows });
}