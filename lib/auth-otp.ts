import crypto from "crypto";
import { pool } from "@/lib/db";

export async function ensureOtpTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_reset_otps (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      reset_token_hash TEXT,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TIMESTAMPTZ NOT NULL,
      reset_expires_at TIMESTAMPTZ,
      used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_password_reset_otps_email ON password_reset_otps (email);
  `);
}

export function hashValue(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

export async function sendOtpEmail(toEmail: string, otp: string) {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.SMTP_FROM || process.env.EMAIL_FROM || "onboarding@resend.dev";

  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: "W-STYLE Password Reset OTP",
        html: `<p>Your 6-digit password reset OTP is <strong>${otp}</strong>. It expires in 10 minutes.</p>`,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Email provider error: ${text}`);
    }
    return { delivered: true, provider: "resend" };
  }

  console.log(`[w-style OTP] Email: ${toEmail} | OTP: ${otp}`);
  return { delivered: false, provider: "console" };
}