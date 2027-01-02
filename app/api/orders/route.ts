import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import {
  getPaymentReferenceError,
  TRANSFER_METHOD_CODES,
} from "@/lib/payments";

const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2).max(140),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(6).max(500),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  payment_method: z.enum(["COD", ...TRANSFER_METHOD_CODES]).default("COD"),
  payment_reference: z.string().trim().max(120).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        variant_id: z.number().int().positive(),
        quantity: z.number().int().positive().max(25),
      })
    )
    .min(1)
    .max(50),
});


export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const res = await pool.query(
    `
    SELECT id, order_number, customer_name, phone, email, city, address,
           subtotal_pkr, shipping_pkr, total_pkr, payment_method, payment_status,
           payment_reference, payment_account_title_snapshot,
           payment_account_identifier_snapshot, payment_instructions_snapshot,
           status, created_at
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
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const paymentMethod = parsed.data.payment_method;
    const paymentReference = parsed.data.payment_reference?.trim() || null;
    let paymentAccountTitle: string | null = null;
    let paymentAccountIdentifier: string | null = null;
    let paymentInstructions: string | null = null;
    const paymentStatus = paymentMethod === "COD" ? "due_on_delivery" : "awaiting_verification";
    const paymentReferenceError = getPaymentReferenceError(paymentMethod, paymentReference);
    if (paymentReferenceError) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { ok: false, error: paymentReferenceError },
        { status: 400 }
      );
    }

    if (paymentMethod !== "COD") {
      const methodRes = await client.query<{
        account_title: string;
        account_identifier: string;
        instructions: string;
      }>(
        `SELECT account_title, account_identifier, instructions
         FROM payment_method_settings
         WHERE method_code = $1 AND is_enabled = TRUE
         FOR SHARE`,
        [paymentMethod]
      );
      const enabledMethod = methodRes.rows[0];
      if (!enabledMethod) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { ok: false, error: "That payment method is not currently available." },
          { status: 400 }
        );
      }
      paymentAccountTitle = enabledMethod.account_title;
      paymentAccountIdentifier = enabledMethod.account_identifier;
      paymentInstructions = enabledMethod.instructions;
    }

    const shippingSettingsRes = await client.query<{
      free_shipping_enabled: boolean;
      free_shipping_threshold_pkr: number;
      flat_shipping_fee_pkr: number;
    }>(
      `SELECT free_shipping_enabled, free_shipping_threshold_pkr, flat_shipping_fee_pkr
       FROM shipping_settings WHERE id = 1 LIMIT 1`
    );

    const shippingSettings = shippingSettingsRes.rows[0];

    if (!shippingSettings) {
      throw new Error("Shipping settings are not configured.");
    }

    const mergedQty = new Map<number, number>();
    for (const item of parsed.data.items) {
      mergedQty.set(item.variant_id, (mergedQty.get(item.variant_id) || 0) + item.quantity);
    }

    for (const qty of mergedQty.values()) {
      if (qty > 25) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { ok: false, error: "Maximum 25 units allowed per product variant." },
          { status: 400 }
        );
      }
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
        category_id: number | null;
      }>(
        `
        SELECT
          pv.id AS variant_id,
          pv.sku,
          pv.size,
          pv.color,
          pv.stock_qty,
          p.title,
          p.price_pkr,
          p.is_active,
          p.category_id
        FROM product_variants pv
        JOIN products p ON p.id = pv.product_id
        WHERE pv.id = $1
        FOR UPDATE OF pv, p
        `,
        [variantId]
      );

      const v = vRes.rows[0];

      if (!v || !v.is_active) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { ok: false, error: "One of the items is unavailable." },
          { status: 400 }
        );
      }

      if (v.category_id !== null) {
        const categoryRes = await client.query<{ is_active: boolean }>(
          `SELECT is_active FROM categories WHERE id = $1 FOR SHARE`,
          [v.category_id]
        );

        if (!categoryRes.rows[0]?.is_active) {
          await client.query("ROLLBACK");
          return NextResponse.json(
            { ok: false, error: "One of the items is unavailable." },
            { status: 400 }
          );
        }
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

    const qualifiesForFreeShipping =
      shippingSettings.free_shipping_enabled &&
      subtotalPkr >= shippingSettings.free_shipping_threshold_pkr;

    const shippingPkr = qualifiesForFreeShipping
      ? 0
      : shippingSettings.flat_shipping_fee_pkr;
    const totalPkr = subtotalPkr + shippingPkr;
    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    const orderNumber = `WS-${Date.now().toString(36).toUpperCase()}-${suffix}`;

    const orderRes = await client.query<{
      id: number;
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
      INSERT INTO orders (
        order_number, user_id, customer_name, phone, email, city, address, notes,
        subtotal_pkr, shipping_pkr, total_pkr, payment_method, payment_status,
        payment_reference, payment_account_title_snapshot,
        payment_account_identifier_snapshot, payment_instructions_snapshot, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, 'pending')
      RETURNING id, order_number, customer_name, city, subtotal_pkr, shipping_pkr,
                total_pkr, payment_method, payment_status, payment_reference,
                payment_account_title_snapshot, payment_account_identifier_snapshot,
                payment_instructions_snapshot, status, created_at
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
        paymentMethod,
        paymentStatus,
        paymentReference,
        paymentAccountTitle,
        paymentAccountIdentifier,
        paymentInstructions,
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
    transactionStarted = false;

    return NextResponse.json(
      { ok: true, order, items: resolvedItems },
      { status: 201 }
    );
  } catch (err) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Order rollback failed:", rollbackError);
      }
    }

    console.error("Order creation failed:", err);
    return NextResponse.json({ ok: false, error: "Could not place order." }, { status: 500 });
  } finally {
    client.release();
  }
}
