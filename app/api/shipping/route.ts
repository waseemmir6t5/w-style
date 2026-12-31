import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query(
      `
      SELECT
        free_shipping_enabled,
        free_shipping_threshold_pkr,
        flat_shipping_fee_pkr
      FROM shipping_settings
      WHERE id = 1
      LIMIT 1
      `
    );

    if (!result.rows[0]) {
      return NextResponse.json(
        { ok: false, error: "Shipping settings unavailable." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { ok: true, settings: result.rows[0] },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Public shipping settings failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not load shipping settings." },
      { status: 500 }
    );
  }
}
