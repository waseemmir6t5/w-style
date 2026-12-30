import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const promotionSchema = z
  .object({
    name: z.string().trim().min(2).max(140),
    description: z.string().trim().max(2000).nullable().optional(),
    discount_type: z.enum(["percentage", "fixed"]),
    discount_value: z.number().int().positive().max(1000000),
    target_type: z.enum(["sitewide", "category", "product"]),
    category_id: z.number().int().positive().nullable().optional(),
    product_id: z.number().int().positive().nullable().optional(),
    max_discount_pkr: z.number().int().positive().nullable().optional(),
    starts_at: z.string().datetime({ offset: true }),
    ends_at: z.string().datetime({ offset: true }).nullable().optional(),
    priority: z.number().int().min(0).max(10000).default(0),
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
      data.ends_at &&
      new Date(data.ends_at).getTime() <= new Date(data.starts_at).getTime()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["ends_at"],
        message: "End date must be after start date.",
      });
    }

    if (
      data.target_type === "sitewide" &&
      (data.category_id != null || data.product_id != null)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["target_type"],
        message: "Sitewide promotions cannot have a category or product.",
      });
    }

    if (
      data.target_type === "category" &&
      (!data.category_id || data.product_id != null)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["category_id"],
        message: "Select a valid category only.",
      });
    }

    if (
      data.target_type === "product" &&
      (!data.product_id || data.category_id != null)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["product_id"],
        message: "Select a valid product only.",
      });
    }
  });

const updateSchema = promotionSchema.extend({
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

// GET: List all promotions
export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const result = await pool.query(
      `
      SELECT
        pr.id,
        pr.name,
        pr.description,
        pr.discount_type,
        pr.discount_value,
        pr.target_type,
        pr.category_id,
        c.name AS category_name,
        pr.product_id,
        p.title AS product_title,
        pr.max_discount_pkr,
        pr.starts_at,
        pr.ends_at,
        pr.priority,
        pr.is_stackable,
        pr.is_active,
        pr.created_at,
        pr.updated_at
      FROM promotions pr
      LEFT JOIN categories c ON c.id = pr.category_id
      LEFT JOIN products p ON p.id = pr.product_id
      ORDER BY pr.created_at DESC, pr.id DESC
      `
    );

    return NextResponse.json({
      ok: true,
      promotions: result.rows,
    });
  } catch (error) {
    console.error("Admin promotions GET failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not load promotions." },
      { status: 500 }
    );
  }
}

// POST: Create a promotion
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

  const parsed = promotionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid promotion details.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const result = await pool.query(
      `
      INSERT INTO promotions (
        name,
        description,
        discount_type,
        discount_value,
        target_type,
        category_id,
        product_id,
        max_discount_pkr,
        starts_at,
        ends_at,
        priority,
        is_stackable,
        is_active
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12, $13
      )
      RETURNING *
      `,
      [
        data.name,
        data.description || null,
        data.discount_type,
        data.discount_value,
        data.target_type,
        data.category_id ?? null,
        data.product_id ?? null,
        data.max_discount_pkr ?? null,
        data.starts_at,
        data.ends_at ?? null,
        data.priority,
        data.is_stackable,
        data.is_active,
      ]
    );

    return NextResponse.json(
      {
        ok: true,
        promotion: result.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin promotion creation failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not create promotion. Check category or product selection." },
      { status: 400 }
    );
  }
}

// PATCH: Edit or activate/pause a promotion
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
        UPDATE promotions
        SET is_active = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING *
        `,
        [toggleParsed.data.is_active, toggleParsed.data.id]
      );

      if (result.rowCount === 0) {
        return NextResponse.json(
          { ok: false, error: "Promotion not found." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        ok: true,
        promotion: result.rows[0],
      });
    } catch (error) {
      console.error("Promotion status update failed:", error);

      return NextResponse.json(
        { ok: false, error: "Could not update promotion status." },
        { status: 500 }
      );
    }
  }

  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid promotion details.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const result = await pool.query(
      `
      UPDATE promotions
      SET
        name = $1,
        description = $2,
        discount_type = $3,
        discount_value = $4,
        target_type = $5,
        category_id = $6,
        product_id = $7,
        max_discount_pkr = $8,
        starts_at = $9,
        ends_at = $10,
        priority = $11,
        is_stackable = $12,
        is_active = $13,
        updated_at = NOW()
      WHERE id = $14
      RETURNING *
      `,
      [
        data.name,
        data.description || null,
        data.discount_type,
        data.discount_value,
        data.target_type,
        data.category_id ?? null,
        data.product_id ?? null,
        data.max_discount_pkr ?? null,
        data.starts_at,
        data.ends_at ?? null,
        data.priority,
        data.is_stackable,
        data.is_active,
        data.id,
      ]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { ok: false, error: "Promotion not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      promotion: result.rows[0],
    });
  } catch (error) {
    console.error("Promotion update failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not update promotion. Check category or product selection." },
      { status: 400 }
    );
  }
}

// DELETE: Remove a promotion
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
      { ok: false, error: "Invalid promotion ID." },
      { status: 400 }
    );
  }

  try {
    const result = await pool.query(
      `DELETE FROM promotions WHERE id = $1 RETURNING id`,
      [parsed.data.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { ok: false, error: "Promotion not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      deleted_id: result.rows[0].id,
    });
  } catch (error) {
    console.error("Promotion deletion failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not delete promotion." },
      { status: 500 }
    );
  }
}