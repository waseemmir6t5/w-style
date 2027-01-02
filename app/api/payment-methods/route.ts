import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { TRANSFER_METHODS } from "@/lib/payments";

export async function GET() {
  try {
    const result = await pool.query<{
      method_code: string;
      account_title: string;
      account_identifier: string;
      instructions: string;
    }>(
      `SELECT method_code, account_title, account_identifier, instructions
       FROM payment_method_settings
       WHERE is_enabled = TRUE
       ORDER BY method_code`
    );

    const methods = result.rows.flatMap((row) => {
      const method = TRANSFER_METHODS.find(({ code }) => code === row.method_code);
      if (!method) return [];
      return [{
        code: method.code,
        label: method.label,
        account_hint: method.accountHint,
        account_title: row.account_title,
        account_identifier: row.account_identifier,
        instructions: row.instructions,
      }];
    });

    return NextResponse.json({ ok: true, methods });
  } catch (error) {
    console.error("Public payment methods GET failed:", error);
    return NextResponse.json(
      { ok: false, error: "Payment methods are temporarily unavailable." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
