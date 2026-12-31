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
export function hashRegistrationOtp(email: string, otp: string): string {
  const secret = process.env.AUTH_OTP_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("AUTH_OTP_SECRET is missing or invalid");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(`${email.toLowerCase()}:${otp}`)
    .digest("hex");
}

export function verifyRegistrationOtpHash(
  email: string,
  otp: string,
  storedHash: string
): boolean {
  const expected = Buffer.from(hashRegistrationOtp(email, otp), "hex");
  const actual = Buffer.from(storedHash, "hex");

  return (
    expected.length === actual.length &&
    crypto.timingSafeEqual(expected, actual)
  );
}

export async function sendRegistrationOtpEmail(
  toEmail: string,
  otp: string
) {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.SMTP_FROM ||
    process.env.EMAIL_FROM ||
    "onboarding@resend.dev";

  if (!resendKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email provider is not configured");
    }

    console.log(`[W-STYLE registration OTP] ${toEmail}: ${otp}`);
    return { delivered: false, provider: "console" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject: "Verify your W-STYLE account",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:32px;color:#171717">
          <h1 style="letter-spacing:3px">W-STYLE.</h1>
          <h2>Verify your email address</h2>
          <p>Use this verification code to complete your W-STYLE registration:</p>
          <div style="font-size:32px;font-weight:bold;letter-spacing:10px;padding:20px 0">
            ${otp}
          </div>
          <p>This code expires in 10 minutes.</p>
          <p>If you did not request this code, you can ignore this email.</p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    throw new Error(`Registration email delivery failed (${response.status})`);
  }

  return { delivered: true, provider: "resend" };
}
