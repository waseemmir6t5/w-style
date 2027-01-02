import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { isSameOriginRequest } from "@/lib/request-security";
import {
  canRejectOrderPayment,
  canVerifyOrderPayment,
  type PaymentStatus,
} from "@/lib/payments";

const updateOrderSchema = z.union([
  z.object({
    order_id: z.number().int().positive(),
    status: z.enum(["pending", "confirmed", "dispatched", "delivered", "cancelled"]),
  }),
  z.object({
    order_id: z.number().int().positive(),
    payment_decision: z.enum(["verify", "reject"]),
  }),
]);

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });

  const res = await pool.query(
    `
    SELECT o.id, o.order_number, o.user_id, o.customer_name, o.phone, o.email,
           o.city, o.address, o.subtotal_pkr, o.shipping_pkr, o.total_pkr,
           o.payment_method, o.payment_status, o.payment_reference,
           o.payment_account_title_snapshot, o.payment_account_identifier_snapshot,
           o.status, o.created_at,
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
  if (!isSameOriginRequest(req.headers)) {
    return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid order update" }, { status: 400 });
  }

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const orderResult = await client.query<{
      id: number;
      order_number: string;
      status: string;
      payment_method: string;
      payment_status: PaymentStatus;
      inventory_released_at: string | null;
    }>(
      `SELECT id, order_number, status, payment_method, payment_status, inventory_released_at
       FROM orders WHERE id = $1 FOR UPDATE`,
      [parsed.data.order_id]
    );
    const order = orderResult.rows[0];
    if (!order) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }

    if ("payment_decision" in parsed.data) {
      if (parsed.data.payment_decision === "verify") {
        if (!canVerifyOrderPayment(order)) {
          await client.query("ROLLBACK");
          transactionStarted = false;
          return NextResponse.json(
            { ok: false, error: "Only pending transfers or delivered COD orders can be marked paid." },
            { status: 409 }
          );
        }
        const updated = await client.query(
          `UPDATE orders
           SET payment_status = 'paid', payment_verified_at = NOW(),
               payment_verified_by = $1,
               status = CASE WHEN payment_method = 'COD' THEN status ELSE 'confirmed' END
           WHERE id = $2
           RETURNING id, order_number, status, payment_method, payment_status`,
          [user.id, order.id]
        );
        await client.query("COMMIT");
        transactionStarted = false;
        return NextResponse.json({ ok: true, order: updated.rows[0] });
      }

      if (!canRejectOrderPayment(order)) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return NextResponse.json(
          { ok: false, error: "Only a pending bank or wallet transfer can be rejected." },
          { status: 409 }
        );
      }

      if (!order.inventory_released_at) {
        await client.query(
          `UPDATE product_variants pv
           SET stock_qty = pv.stock_qty + lines.quantity
           FROM (
             SELECT variant_id, SUM(quantity)::INT AS quantity
             FROM order_items
             WHERE order_id = $1 AND variant_id IS NOT NULL
             GROUP BY variant_id
           ) AS lines
           WHERE pv.id = lines.variant_id`,
          [order.id]
        );
      }
      const rejected = await client.query(
        `UPDATE orders
         SET payment_status = 'rejected', status = 'cancelled',
             inventory_released_at = COALESCE(inventory_released_at, NOW())
         WHERE id = $1
         RETURNING id, order_number, status, payment_method, payment_status`,
        [order.id]
      );
      await client.query("COMMIT");
      transactionStarted = false;
      return NextResponse.json({ ok: true, order: rejected.rows[0] });
    }

    const nextStatus = parsed.data.status;
    if (order.status === "cancelled" && nextStatus !== "cancelled") {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json({ ok: false, error: "Cancelled orders cannot be reopened." }, { status: 409 });
    }
    if (
      ["confirmed", "dispatched", "delivered"].includes(nextStatus) &&
      order.payment_method !== "COD" &&
      order.payment_status !== "paid"
    ) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { ok: false, error: "Verify the transfer before confirming or dispatching this order." },
        { status: 409 }
      );
    }
    if (order.status === "cancelled") {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json({ ok: false, error: "This order is already cancelled." }, { status: 409 });
    }
    if (nextStatus === "cancelled" && ["dispatched", "delivered"].includes(order.status)) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { ok: false, error: "Dispatched or delivered orders cannot be cancelled from this screen." },
        { status: 409 }
      );
    }

    if (nextStatus === "cancelled" && !order.inventory_released_at) {
      await client.query(
        `UPDATE product_variants pv
         SET stock_qty = pv.stock_qty + lines.quantity
         FROM (
           SELECT variant_id, SUM(quantity)::INT AS quantity
           FROM order_items
           WHERE order_id = $1 AND variant_id IS NOT NULL
           GROUP BY variant_id
         ) AS lines
         WHERE pv.id = lines.variant_id`,
        [order.id]
      );
    }

    const cancelledPaymentStatus =
      nextStatus === "cancelled" &&
      ["due_on_delivery", "awaiting_verification"].includes(order.payment_status)
        ? "cancelled"
        : order.payment_status;
    const updated = await client.query(
      `UPDATE orders
       SET status = $1,
           payment_status = $2,
           inventory_released_at = CASE
             WHEN $1 = 'cancelled' THEN COALESCE(inventory_released_at, NOW())
             ELSE inventory_released_at
           END
       WHERE id = $3
       RETURNING id, order_number, status, payment_method, payment_status`,
      [nextStatus, cancelledPaymentStatus, order.id]
    );

    await client.query("COMMIT");
    transactionStarted = false;
    return NextResponse.json({ ok: true, order: updated.rows[0] });
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Admin order rollback failed:", rollbackError);
      }
    }
    console.error("Admin order update failed:", error);
    return NextResponse.json({ ok: false, error: "Could not update order." }, { status: 500 });
  } finally {
    client.release();
  }
}
