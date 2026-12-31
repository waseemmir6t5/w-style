import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { buildSessionCookie, createSession, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Email and password are required." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const found = await pool.query<{
    id: number;
    name: string;
    email: string;
    phone: string | null;
    password_hash: string;
    role: "customer" | "admin";
    email_verified_at: Date | null;
  }>(
    `SELECT id, name, email, phone, password_hash, role, email_verified_at FROM users WHERE email = $1 LIMIT 1`,
    [email]
  );

  const row = found.rows[0];
  if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
    return NextResponse.json({ ok: false, error: "Invalid email or password." }, { status: 401 });
  }

  if (!row.email_verified_at) {
    return NextResponse.json(
      { ok: false, error: "Please verify your email before logging in." },
      { status: 403 }
    );
  }

  const { rawToken, expiresAt } = await createSession(row.id);
  const user = { id: row.id, name: row.name, email: row.email, phone: row.phone, role: row.role };

  const res = NextResponse.json({ ok: true, user });
  res.cookies.set(buildSessionCookie(rawToken, expiresAt));
  return res;
}

