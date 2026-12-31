
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import {
  generateOtpCode,
  hashRegistrationOtp,
  sendRegistrationOtpEmail,
} from "@/lib/auth-otp";

const signupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  password: z.string().min(8).max(128),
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

  const parsed = signupSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please provide a valid name, email, and password of at least 8 characters.",
      },
      { status: 400 }
    );
  }

  const { name, phone, password } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  let client;

  try {
    // Validate configuration before creating pending registration.
    if (!process.env.AUTH_OTP_SECRET || process.env.AUTH_OTP_SECRET.length < 32) {
      throw new Error("Registration OTP security configuration is missing.");
    }

    const passwordHash = hashPassword(password);
    const otp = generateOtpCode();
    const otpHash = hashRegistrationOtp(email, otp);

    client = await pool.connect();

    let isNewRegistration = false;

    await client.query("BEGIN");

    try {
      // Serialize registration requests for the same email.
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtext($1))",
        [email]
      );

      const existingUser = await client.query(
        "SELECT id FROM users WHERE email = $1 LIMIT 1",
        [email]
      );

      if ((existingUser.rowCount ?? 0) > 0) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          {
            ok: false,
            error: "Unable to register with these details.",
          },
          { status: 409 }
        );
      }

      const pendingResult = await client.query<{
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

      const pending = pendingResult.rows[0];

      if (pending) {
        const elapsed =
          Date.now() - new Date(pending.last_sent_at).getTime();

        if (elapsed < RESEND_COOLDOWN_MS) {
          await client.query("ROLLBACK");

          return NextResponse.json(
            {
              ok: false,
              error: "Please wait before requesting another verification code.",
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
            {
              ok: false,
              error: "Verification request limit reached. Please try again later.",
            },
            { status: 429 }
          );
        }

        await client.query(
          `
          UPDATE pending_registrations
          SET
            name = $1,
            phone = $2,
            password_hash = $3,
            otp_hash = $4,
            attempts = 0,
            resend_count = resend_count + 1,
            last_sent_at = NOW(),
            expires_at = NOW() + INTERVAL '10 minutes'
          WHERE email = $5
          `,
          [name, phone || null, passwordHash, otpHash, email]
        );
      } else {
        await client.query(
          `
          INSERT INTO pending_registrations (
            name,
            email,
            phone,
            password_hash,
            otp_hash,
            attempts,
            resend_count,
            last_sent_at,
            expires_at
          )
          VALUES (
            $1, $2, $3, $4, $5,
            0, 0, NOW(),
            NOW() + INTERVAL '10 minutes'
          )
          `,
          [name, email, phone || null, passwordHash, otpHash]
        );

        isNewRegistration = true;
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }

    // Release database connection before external email request.
    client.release();
    client = undefined;

    try {
      await sendRegistrationOtpEmail(email, otp);
    } catch (error) {
      console.error("Registration email delivery failed:", error);

      // Keep pending record. Its OTP expires automatically.
      // A new code can be requested after the cooldown.
      return NextResponse.json(
        {
          ok: false,
          error: "Verification email could not be sent. Please try again after a short wait.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        requiresVerification: true,
        message: "Verification code sent to your email.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Signup initiation failed:", error);

    return NextResponse.json(
      {
        ok: false,
        error: "Unable to start registration. Please try again.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
