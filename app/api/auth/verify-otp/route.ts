import crypto from "crypto";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { ensureOtpTable, hashValue } from "@/lib/auth-otp";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const otp = String(body?.otp || "").trim();

    if (!email || !/^\d{6}$/.test(otp)) {
      return NextResponse.json({ ok: false, error: "Valid email and 6-digit OTP required" }, { status: 400 });
    }

    await ensureOtpTable();

    const rowRes = await pool.query<{
      id: number;
      otp_hash: string;
      attempts: number;
      expires_at: string;
    }>(
      `
      SELECT id, otp_hash, attempts, expires_at
      FROM password_reset_otps
      WHERE email = $1 AND used_at IS NULL
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [email]
    );

    const record = rowRes.rows[0];
    if (!record) {
      return NextResponse.json({ ok: false, error: "Invalid or expired OTP" }, { status: 400 });
    }

    if (new Date(record.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ ok: false, error: "OTP has expired" }, { status: 400 });
    }

    if (record.attempts >= 5) {
      return NextResponse.json({ ok: false, error: "Too many OTP attempts" }, { status: 429 });
    }

    if (hashValue(otp) !== record.otp_hash) {
      await pool.query(`UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = $1`, [record.id]);
      return NextResponse.json({ ok: false, error: "Incorrect OTP" }, { status: 400 });
    }

    const resetToken = crypto.randomBytes(24).toString("hex");
    await pool.query(
      `
      UPDATE password_reset_otps
      SET reset_token_hash = $1, reset_expires_at = NOW() + INTERVAL '15 minutes'
      WHERE id = $2
      `,
      [hashValue(resetToken), record.id]
    );

    return NextResponse.json({ ok: true, resetToken });
  } catch (err) {
    console.error("verify-otp error:", err);
    return NextResponse.json({ ok: false, error: "OTP verification failed" }, { status: 500 });
  }
}