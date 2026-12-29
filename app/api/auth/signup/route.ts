import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { buildSessionCookie, createSession, hashPassword } from "@/lib/auth";

const signupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  password: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please provide valid name, email, and password (min 8 chars)." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await pool.query(`SELECT id FROM users WHERE email = $1 LIMIT 1`, [email]);
  if ((existing.rowCount ?? 0) > 0) {
    return NextResponse.json({ ok: false, error: "An account with this email already exists." }, { status: 409 });
  }

  const passwordHash = hashPassword(parsed.data.password);
  const inserted = await pool.query<{
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: "customer" | "admin";
  }>(
    `
    INSERT INTO users (name, email, phone, password_hash, role)
    VALUES ($1, $2, $3, $4, 'customer')
    RETURNING id, name, email, phone, role
    `,
    [parsed.data.name, email, parsed.data.phone || null, passwordHash]
  );

  const user = inserted.rows[0];
  const { rawToken, expiresAt } = await createSession(user.id);

  const res = NextResponse.json({ ok: true, user }, { status: 201 });
  res.cookies.set(buildSessionCookie(rawToken, expiresAt));
  return res;
}