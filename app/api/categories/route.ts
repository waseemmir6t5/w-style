import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query(
      `
      SELECT id, slug, name, description, image_url, sort_order
      FROM categories
      WHERE is_active = TRUE
      ORDER BY sort_order ASC, name ASC
      `
    );

    return NextResponse.json(
      { ok: true, categories: result.rows },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("Public categories error:", error);
    return NextResponse.json({ ok: false, error: "Unable to load categories" }, { status: 500 });
  }
}
