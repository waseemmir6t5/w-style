
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const shippingSchema = z.object({
  free_shipping_enabled: z.boolean(),
  free_shipping_threshold_pkr: z.number().int().min(0).max(100000000),
  flat_shipping_fee_pkr: z.number().int().min(0).max(100000000),
});

async function requireAdmin() {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  if (user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Forbidden" },
      { status: 403 }
    );
  }

  return null;
}

// GET: Current shipping configuration
export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const result = await pool.query(
      `
      SELECT
        id,
        free_shipping_enabled,
        free_shipping_threshold_pkr,
        flat_shipping_fee_pkr,
        updated_at
      FROM shipping_settings
      WHERE id = 1
      LIMIT 1
      `
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { ok: false, error: "Shipping settings not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Shipping settings GET failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not load shipping settings." },
      { status: 500 }
    );
  }
}

// PATCH: Update shipping configuration
export async function PATCH(req: NextRequest) {
  const authError = await requireAdmin();
  if (authError) return authError;

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const parsed = shippingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid shipping settings.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const result = await pool.query(
      `
      INSERT INTO shipping_settings (
        id,
        free_shipping_enabled,
        free_shipping_threshold_pkr,
        flat_shipping_fee_pkr,
        updated_at
      )
      VALUES (1, $1, $2, $3, NOW())
      ON CONFLICT (id)
      DO UPDATE SET
        free_shipping_enabled = EXCLUDED.free_shipping_enabled,
        free_shipping_threshold_pkr = EXCLUDED.free_shipping_threshold_pkr,
        flat_shipping_fee_pkr = EXCLUDED.flat_shipping_fee_pkr,
        updated_at = NOW()
      RETURNING *
      `,
      [
        data.free_shipping_enabled,
        data.free_shipping_threshold_pkr,
        data.flat_shipping_fee_pkr,
      ]
    );

    return NextResponse.json({
      ok: true,
      message: "Shipping settings updated successfully.",
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Shipping settings update failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not update shipping settings." },
      { status: 500 }
    );
  }
}
