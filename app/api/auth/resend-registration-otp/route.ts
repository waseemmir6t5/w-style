import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import {
  generateOtpCode,
  hashRegistrationOtp,
  sendRegistrationOtpEmail,
} from "@/lib/auth-otp";

const resendSchema = z.object({
  email: z.string().trim().email().max(160),
});

const RESEND_COOLDOWN_MS = 60_000;
const MAX_RESENDS = 3;

export async function POST(req: NextRequest) {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const parsed = resendSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please provide a valid email address." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();

  if (
    !process.env.AUTH_OTP_SECRET ||
    process.env.AUTH_OTP_SECRET.length < 32
  ) {
    console.error("Registration OTP security configuration is missing.");

    return NextResponse.json(
      { ok: false, error: "Unable to process your request." },
      { status: 500 }
    );
  }

  const client = await pool.connect();

  let otpToSend: string | null = null;
  let pendingId: string | null = null;

  try {
    await client.query("BEGIN");

    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext($1))",
      [email]
    );

    const result = await client.query<{
      id: string;
      resend_count: number;
      last_sent_at: Date;
    }>(
      `
      SELECT id, resend_count, last_sent_at
      FROM pending_registrations
      WHERE email = $1
      FOR UPDATE
      `,
      [email]
    );

    const pending = result.rows[0];

    if (!pending) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { ok: false, error: "No pending registration found. Please sign up again." },
        { status: 404 }
      );
    }

    const elapsed =
      Date.now() - new Date(pending.last_sent_at).getTime();

    if (elapsed < RESEND_COOLDOWN_MS) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          ok: false,
          error: "Please wait before requesting another code.",
          retryAfter: Math.ceil(
            (RESEND_COOLDOWN_MS - elapsed) / 1000
          ),
        },
        { status: 429 }
      );
    }

    if (pending.resend_count >= MAX_RESENDS) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { ok: false, error: "Maximum resend limit reached. Please try again later." },
        { status: 429 }
      );
    }

    const otp = generateOtpCode();
    const otpHash = hashRegistrationOtp(email, otp);

    await client.query(
      `
      UPDATE pending_registrations
      SET
        otp_hash = $1,
        attempts = 0,
        resend_count = resend_count + 1,
        last_sent_at = NOW(),
        expires_at = NOW() + INTERVAL '10 minutes'
      WHERE id = $2
      `,
      [otpHash, pending.id]
    );

    otpToSend = otp;
    pendingId = pending.id;

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);

    console.error("Registration OTP resend preparation failed:", error);

    return NextResponse.json(
      { ok: false, error: "Unable to resend verification code." },
      { status: 500 }
    );
  } finally {
    client.release();
  }

  if (!otpToSend || !pendingId) {
    return NextResponse.json(
      { ok: false, error: "Unable to prepare verification code." },
      { status: 500 }
    );
  }

  try {
    await sendRegistrationOtpEmail(email, otpToSend);

    return NextResponse.json({
      ok: true,
      message: "A new verification code has been sent.",
    });
  } catch (error) {
    console.error("Registration OTP resend email failed:", error);

    await pool.query(
      `
      UPDATE pending_registrations
      SET expires_at = NOW()
      WHERE id = $1
      `,
      [pendingId]
    );

    return NextResponse.json(
      { ok: false, error: "Email delivery failed. Please try again after a short wait." },
      { status: 502 }
    );
  }
}

