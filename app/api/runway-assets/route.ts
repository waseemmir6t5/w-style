import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  await headers();
  try {
    const result = await pool.query(
      `SELECT ra.id, ra.asset_kind, ra.gender, ra.size_profile,
              ra.product_variant_id, ra.asset_url,
              ra.display_name, ra.description, ra.animation_names,
              pv.size AS variant_size, pv.color AS variant_color,
              p.slug AS product_slug, p.title AS product_title
       FROM runway_assets ra
       LEFT JOIN product_variants pv ON pv.id = ra.product_variant_id
       LEFT JOIN products p ON p.id = pv.product_id
       WHERE ra.is_active = TRUE
         AND (ra.product_variant_id IS NULL OR p.is_active = TRUE)
       ORDER BY ra.asset_kind, ra.gender, ra.size_profile, ra.id`
    );

    return NextResponse.json(
      { ok: true, assets: result.rows },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    const missingMigration =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "42P01";
    if (!missingMigration) console.error("Public Runway asset lookup error:", error);
    return NextResponse.json(
      {
        ok: false,
        error: missingMigration
          ? "Runway 3D assets are not set up yet. The store administrator must apply the Runway asset migration."
          : "Runway assets are not available right now.",
      },
      { status: missingMigration ? 503 : 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
