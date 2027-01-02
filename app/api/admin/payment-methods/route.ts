import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import { TRANSFER_METHOD_CODES, TRANSFER_METHODS } from "@/lib/payments";

const methodSchema = z.object({
  method_code: z.enum(TRANSFER_METHOD_CODES),
  is_enabled: z.boolean(),
  account_title: z.string().trim().max(160),
  account_identifier: z.string().trim().max(160),
  instructions: z.string().trim().max(500),
});

const updateSchema = z.object({
  methods: z.array(methodSchema).length(TRANSFER_METHODS.length),
}).superRefine(({ methods }, context) => {
  const codes = new Set(methods.map(({ method_code }) => method_code));
  if (codes.size !== TRANSFER_METHODS.length ||
    TRANSFER_METHODS.some(({ code }) => !codes.has(code))) {
    context.addIssue({
      code: "custom",
      message: "Include each supported payment method exactly once.",
      path: ["methods"],
    });
  }

  methods.forEach((method, index) => {
    if (method.is_enabled && (method.account_title.length < 2 || method.account_identifier.length < 5)) {
      context.addIssue({
        code: "custom",
        message: "Enabled methods require a valid account title and account identifier.",
        path: ["methods", index],
      });
    }
  });
});

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }
  return null;
}

export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const result = await pool.query(
      `SELECT method_code, is_enabled, account_title, account_identifier,
              instructions, updated_at
       FROM payment_method_settings
       ORDER BY method_code`
    );
    return NextResponse.json({ ok: true, methods: result.rows });
  } catch (error) {
    console.error("Admin payment methods GET failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load payment settings. Apply the payment methods migration first." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const authError = await requireAdmin();
  if (authError) return authError;
  if (!isSameOriginRequest(request.headers)) {
    return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid payment settings.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const method of parsed.data.methods) {
      await client.query(
        `UPDATE payment_method_settings
         SET is_enabled = $2, account_title = $3, account_identifier = $4,
             instructions = $5, updated_at = NOW()
         WHERE method_code = $1`,
        [
          method.method_code,
          method.is_enabled,
          method.account_title,
          method.account_identifier,
          method.instructions,
        ]
      );
    }
    await client.query("COMMIT");
    return NextResponse.json({ ok: true, message: "Payment settings saved." });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Payment settings rollback failed:", rollbackError);
    }
    console.error("Admin payment methods PATCH failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not save payment settings." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
