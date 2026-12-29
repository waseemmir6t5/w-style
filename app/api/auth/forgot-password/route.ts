import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { ensureOtpTable, generateOtpCode, hashValue, sendOtpEmail } from "@/lib/auth-otp";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return NextResponse.json({ ok: false, error: "Valid email required" }, { status: 400 });
    }

    await ensureOtpTable();

    const userRes = await pool.query<{ id: number; email: string }>(
      `SELECT id, email FROM users WHERE LOWER(email) = $1 LIMIT 1`,
      [email]
    );

    if (userRes.rowCount === 0) {
      return NextResponse.json({
        ok: true,
        message: "If an account exists with this email, an OTP has been sent.",
      });
    }

    const user = userRes.rows[0];
    const otp = generateOtpCode();
    const otpHash = hashValue(otp);

    await pool.query(
      `UPDATE password_reset_otps SET used_at = NOW() WHERE email = $1 AND used_at IS NULL`,
      [user.email.toLowerCase()]
    );

    await pool.query(
      `
      INSERT INTO password_reset_otps (user_id, email, otp_hash, expires_at)
      VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes')
      `,
      [user.id, user.email.toLowerCase(), otpHash]
    );

    const delivery = await sendOtpEmail(user.email, otp);

    return NextResponse.json({
      ok: true,
      message: delivery.delivered
        ? "OTP sent to your email address."
        : "OTP generated for local development (check server console).",
      ...(process.env.NODE_ENV !== "production" && !delivery.delivered ? { devOtp: otp } : {}),
    });
  } catch (err) {
    console.error("forgot-password error:", err);
    return NextResponse.json({ ok: false, error: "Unable to process OTP request" }, { status: 500 });
  }
}