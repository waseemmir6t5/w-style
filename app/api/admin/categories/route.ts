
import { connection, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  await connection();

  try {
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

    const result = await pool.query(
      `
      SELECT id, slug, name, description, image_url, sort_order
      FROM categories
      ORDER BY sort_order ASC, name ASC
      `
    );

    return NextResponse.json({
      ok: true,
      categories: result.rows,
    });
  } catch (error) {
    console.error("Admin categories error:", error);

    return NextResponse.json(
      { ok: false, error: "Unable to load categories" },
      { status: 500 }
    );
  }
}

