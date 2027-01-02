import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });

  const res = await pool.query(
    `SELECT id, name, email, phone, role, email_verified_at, created_at
     FROM users
     ORDER BY created_at DESC
     LIMIT 200`
  );

  return NextResponse.json({ ok: true, users: res.rows });
}

export async function PATCH() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  return NextResponse.json(
    { ok: false, error: "Admin role changes are disabled. The store uses one owner admin provisioned out of band." },
    { status: 403 }
  );
}