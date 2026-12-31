import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { buildSessionCookie, createSession } from "@/lib/auth";
import { verifyRegistrationOtpHash } from "@/lib/auth-otp";

const verifySchema = z.object({
  email: z.string().trim().email().max(160),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit code"),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email and 6-digit OTP." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const otp = parsed.data.otp;

  const client = await pool.connect();
  let inTransaction = false;

  try {
    await client.query("BEGIN");
    inTransaction = true;

    const pendingRes = await client.query<{
      id: string;
      name: string;
      email: string;
      phone: string | null;
      password_hash: string;
      otp_hash: string;
      attempts: number;
      expires_at: Date;
    }>(
      `SELECT id, name, email, phone, password_hash, otp_hash, attempts, expires_at
       FROM pending_registrations
       WHERE email = $1
       FOR UPDATE`,
      [email]
    );

    const pending = pendingRes.rows[0];
    if (!pending) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return NextResponse.json(
        { ok: false, error: "No pending registration found. Please sign up again." },
        { status: 404 }
      );
    }

    const now = new Date();
    if (new Date(pending.expires_at).getTime() <= now.getTime()) {
      await client.query("DELETE FROM pending_registrations WHERE id = $1", [pending.id]);
      await client.query("COMMIT");
      inTransaction = false;
      return NextResponse.json(
        { ok: false, error: "Verification code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (pending.attempts >= 5) {
      await client.query("COMMIT");
      inTransaction = false;
      return NextResponse.json(
        { ok: false, error: "Too many incorrect attempts. Please request a new code." },
        { status: 429 }
      );
    }

    const isValidOtp = verifyRegistrationOtpHash(email, otp, pending.otp_hash);
    if (!isValidOtp) {
      const nextAttempts = pending.attempts + 1;
      await client.query(
        `UPDATE pending_registrations
         SET attempts = $2
         WHERE id = $1`,
        [pending.id, nextAttempts]
      );
      await client.query("COMMIT");
      inTransaction = false;

      const remaining = Math.max(0, 5 - nextAttempts);
      return NextResponse.json(
        {
          ok: false,
          error:
            remaining > 0
              ? `Invalid verification code. ${remaining} attempt(s) remaining.`
              : "Too many incorrect attempts. Please request a new code.",
        },
        { status: 400 }
      );
    }

    const existingUser = await client.query<{ id: number }>(
      `SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1`,
      [email]
    );
    if (existingUser.rows[0]) {
      await client.query("DELETE FROM pending_registrations WHERE id = $1", [pending.id]);
      await client.query("COMMIT");
      inTransaction = false;
      return NextResponse.json(
        { ok: false, error: "An account with this email already exists. Please log in." },
        { status: 409 }
      );
    }

    const insertedUser = await client.query<{
      id: number;
      name: string;
      email: string;
      phone: string | null;
      role: string;
    }>(
      `INSERT INTO users (name, email, phone, password_hash, role, email_verified_at)
       VALUES ($1, $2, $3, $4, 'customer', NOW())
       RETURNING id, name, email, phone, role`,
      [pending.name, pending.email, pending.phone, pending.password_hash]
    );

    const user = insertedUser.rows[0];
    await client.query("DELETE FROM pending_registrations WHERE id = $1", [pending.id]);
    await client.query("COMMIT");
    inTransaction = false;

    const session = await createSession(user.id);
    const cookie = buildSessionCookie(session.rawToken, session.expiresAt);

    const res = NextResponse.json(
      {
        ok: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      },
      { status: 201 }
    );

    res.cookies.set(cookie.name, cookie.value, { httpOnly: cookie.httpOnly, sameSite: cookie.sameSite, path: cookie.path, expires: cookie.expires, secure: cookie.secure });
    return res;
  } catch (err: unknown) {
    if (inTransaction) {
      try {
        await client.query("ROLLBACK");
      } catch {}
    }

    const pgErr = err as { code?: string };
    if (pgErr?.code === "23505") {
      return NextResponse.json(
        { ok: false, error: "An account with this email already exists. Please log in." },
        { status: 409 }
      );
    }

    console.error("verify-registration error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to verify registration right now." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

