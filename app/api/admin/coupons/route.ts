
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3)
      .max(60)
      .transform((value) => value.toUpperCase())
      .refine((value) => /^[A-Z0-9_-]+$/.test(value), {
        message: "Coupon code can contain only letters, numbers, hyphens and underscores.",
      }),
    description: z.string().trim().max(220).nullable().optional(),
    discount_type: z.enum(["percentage", "fixed"]),
    discount_value: z.number().int().positive().max(1000000),
    min_order_pkr: z.number().int().min(0).max(100000000).default(0),
    max_discount_pkr: z.number().int().positive().nullable().optional(),
    starts_at: z.string().datetime({ offset: true }),
    expires_at: z.string().datetime({ offset: true }).nullable().optional(),
    usage_limit: z.number().int().positive().nullable().optional(),
    per_customer_limit: z.number().int().positive().max(100000).default(1),
    is_stackable: z.boolean().default(false),
    is_active: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.discount_type === "percentage" && data.discount_value > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["discount_value"],
        message: "Percentage discount cannot exceed 100.",
      });
    }

    if (
      data.expires_at &&
      new Date(data.expires_at).getTime() <= new Date(data.starts_at).getTime()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expires_at"],
        message: "Expiry date must be after the start date.",
      });
    }
  });

const updateSchema = couponSchema.extend({
  id: z.number().int().positive(),
});

const toggleSchema = z.object({
  id: z.number().int().positive(),
  is_active: z.boolean(),
});

const deleteSchema = z.object({
  id: z.number().int().positive(),
});

async function requireAdmin() {
  const user = await getSessionUser();

  if (!user) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }

  if (user.role !== "admin") {
    return {
      error: NextResponse.json(
        { ok: false, error: "Forbidden" },
        { status: 403 }
      ),
    };
  }

  return { error: null };
}

// GET: List coupons and redemption counts
export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const result = await pool.query(
      `
      SELECT
        c.id,
        c.code,
        c.description,
        c.discount_type,
        c.discount_value,
        c.min_order_pkr,
        c.max_discount_pkr,
        c.starts_at,
        c.expires_at,
        c.usage_limit,
        c.usage_count,
        c.per_customer_limit,
        c.is_stackable,
        c.is_active,
        c.created_at,
        c.updated_at,
        COUNT(cr.id)::int AS redemption_count
      FROM coupons c
      LEFT JOIN coupon_redemptions cr ON cr.coupon_id = c.id
      GROUP BY c.id
      ORDER BY c.created_at DESC, c.id DESC
      `
    );

    return NextResponse.json({
      ok: true,
      coupons: result.rows,
    });
  } catch (error) {
    console.error("Admin coupons GET failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not load coupons." },
      { status: 500 }
    );
  }
}

// POST: Create a coupon
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const parsed = couponSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid coupon details.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const result = await pool.query(
      `
      INSERT INTO coupons (
        code,
        description,
        discount_type,
        discount_value,
        min_order_pkr,
        max_discount_pkr,
        starts_at,
        expires_at,
        usage_limit,
        per_customer_limit,
        is_stackable,
        is_active
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12
      )
      RETURNING *
      `,
      [
        data.code,
        data.description || null,
        data.discount_type,
        data.discount_value,
        data.min_order_pkr,
        data.max_discount_pkr ?? null,
        data.starts_at,
        data.expires_at ?? null,
        data.usage_limit ?? null,
        data.per_customer_limit,
        data.is_stackable,
        data.is_active,
      ]
    );

    return NextResponse.json(
      { ok: true, coupon: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      return NextResponse.json(
        { ok: false, error: "This coupon code already exists." },
        { status: 409 }
      );
    }

    console.error("Admin coupon creation failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not create coupon." },
      { status: 500 }
    );
  }
}

// PATCH: Edit or enable/disable a coupon
export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const toggleParsed = toggleSchema.safeParse(body);

  if (toggleParsed.success) {
    try {
      const result = await pool.query(
        `
        UPDATE coupons
        SET is_active = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING *
        `,
        [toggleParsed.data.is_active, toggleParsed.data.id]
      );

      if (result.rowCount === 0) {
        return NextResponse.json(
          { ok: false, error: "Coupon not found." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        ok: true,
        coupon: result.rows[0],
      });
    } catch (error) {
      console.error("Coupon status update failed:", error);

      return NextResponse.json(
        { ok: false, error: "Could not update coupon status." },
        { status: 500 }
      );
    }
  }

  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid coupon details.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const result = await pool.query(
      `
      UPDATE coupons
      SET
        code = $1,
        description = $2,
        discount_type = $3,
        discount_value = $4,
        min_order_pkr = $5,
        max_discount_pkr = $6,
        starts_at = $7,
        expires_at = $8,
        usage_limit = $9,
        per_customer_limit = $10,
        is_stackable = $11,
        is_active = $12,
        updated_at = NOW()
      WHERE id = $13
        AND ($9::int IS NULL OR $9 >= usage_count)
      RETURNING *
      `,
      [
        data.code,
        data.description || null,
        data.discount_type,
        data.discount_value,
        data.min_order_pkr,
        data.max_discount_pkr ?? null,
        data.starts_at,
        data.expires_at ?? null,
        data.usage_limit ?? null,
        data.per_customer_limit,
        data.is_stackable,
        data.is_active,
        data.id,
      ]
    );

    if (result.rowCount === 0) {
      const existing = await pool.query(
        `SELECT id FROM coupons WHERE id = $1`,
        [data.id]
      );

      if (existing.rowCount === 0) {
        return NextResponse.json(
          { ok: false, error: "Coupon not found." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          ok: false,
          error: "Usage limit cannot be lower than the current usage count.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      coupon: result.rows[0],
    });
  } catch (error) {
    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      return NextResponse.json(
        { ok: false, error: "This coupon code already exists." },
        { status: 409 }
      );
    }

    console.error("Coupon update failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not update coupon." },
      { status: 500 }
    );
  }
}

// DELETE: Delete a coupon that has no redemption history
export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const parsed = deleteSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid coupon ID." },
      { status: 400 }
    );
  }

  try {
    const result = await pool.query(
      `DELETE FROM coupons WHERE id = $1 RETURNING id`,
      [parsed.data.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { ok: false, error: "Coupon not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      deleted_id: result.rows[0].id,
    });
  } catch (error) {
    const dbError = error as { code?: string };

    if (dbError.code === "23503") {
      return NextResponse.json(
        {
          ok: false,
          error: "This coupon has redemption history and cannot be deleted. Disable it instead.",
        },
        { status: 409 }
      );
    }

    console.error("Coupon deletion failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not delete coupon." },
      { status: 500 }
    );
  }
}
