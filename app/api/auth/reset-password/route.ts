import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { ensureOtpTable, hashValue } from "@/lib/auth-otp";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const resetToken = String(body?.resetToken || "").trim();
    const newPassword = String(body?.password || "");

    if (!email || !resetToken || newPassword.length < 8) {
      return NextResponse.json(
        { ok: false, error: "Email, valid reset token, and 8+ char password required" },
        { status: 400 }
      );
    }

    await ensureOtpTable();

    const rowRes = await pool.query<{ id: number; user_id: number; reset_expires_at: string | null }>(
      `
      SELECT id, user_id, reset_expires_at
      FROM password_reset_otps
      WHERE email = $1
        AND reset_token_hash = $2
        AND used_at IS NULL
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [email, hashValue(resetToken)]
    );

    const record = rowRes.rows[0];
    if (!record || !record.reset_expires_at || new Date(record.reset_expires_at).getTime() < Date.now()) {
      return NextResponse.json({ ok: false, error: "Reset session expired or invalid" }, { status: 400 });
    }

    const passwordHash = hashPassword(newPassword);

    await pool.query("BEGIN");
    await pool.query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [passwordHash, record.user_id]);
    await pool.query(`UPDATE password_reset_otps SET used_at = NOW() WHERE id = $1`, [record.id]);
    await pool.query("COMMIT");

    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  } catch (err) {
    await pool.query("ROLLBACK").catch(() => {});
    console.error("reset-password error:", err);
    return NextResponse.json({ ok: false, error: "Failed to reset password" }, { status: 500 });
  }
}