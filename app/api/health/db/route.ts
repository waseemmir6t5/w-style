import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query<{ now: string; db: string }>(
      "SELECT NOW()::text AS now, current_database() AS db"
    );
    return NextResponse.json({ ok: true, ...result.rows[0] });
  } catch (error) {
    console.error("DB health check failed:", error);
    return NextResponse.json(
      { ok: false, error: "Database connection failed" },
      { status: 500 }
    );
  }
}
