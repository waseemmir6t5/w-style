
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { safeImageUrlSchema } from "@/lib/schemas/image-url";

const updateCategorySchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).nullable(),
  image_url: safeImageUrlSchema.nullable(),
});

const updateCategoryStatusSchema = z.object({
  is_active: z.boolean(),
}).strict();

type CategoryRouteContext = {
  params: Promise<{ id: string }>;
};

function parseCategoryId(rawId: string) {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function PUT(
  request: NextRequest,
  context: CategoryRouteContext
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "admin") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const id = parseCategoryId((await context.params).id);
    if (id === null) {
      return NextResponse.json({ ok: false, error: "Invalid category ID" }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = updateCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid category data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { slug, name, description, image_url } = parsed.data;

    const result = await pool.query(
      `
      UPDATE categories
      SET slug = $1, name = $2, description = $3, image_url = $4
      WHERE id = $5
      RETURNING id, slug, name, description, image_url, sort_order, is_active
      `,
      [slug, name, description, image_url, id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ ok: false, error: "Category not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, category: result.rows[0] });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return NextResponse.json(
        { ok: false, error: "A category with this URL slug already exists" },
        { status: 409 }
      );
    }
    console.error("Admin category update error:", error);
    return NextResponse.json({ ok: false, error: "Unable to update category" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: CategoryRouteContext
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "admin") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const id = parseCategoryId((await context.params).id);
    if (id === null) {
      return NextResponse.json({ ok: false, error: "Invalid category ID" }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = updateCategoryStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Expected is_active: true or false" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
      UPDATE categories
      SET is_active = $1
      WHERE id = $2
      RETURNING id, slug, name, description, image_url, sort_order, is_active
      `,
      [parsed.data.is_active, id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ ok: false, error: "Category not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      category: result.rows[0],
      message: parsed.data.is_active
        ? "Category reactivated successfully"
        : "Category archived successfully",
    });
  } catch (error) {
    console.error("Admin category status update error:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to update category status" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: CategoryRouteContext
) {
  let client: PoolClient | null = null;
  let transactionStarted = false;

  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "admin") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const id = parseCategoryId((await context.params).id);
    if (id === null) {
      return NextResponse.json({ ok: false, error: "Invalid category ID" }, { status: 400 });
    }

    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const category = await client.query(
      "SELECT id FROM categories WHERE id = $1 FOR UPDATE",
      [id]
    );

    if (category.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json({ ok: false, error: "Category not found" }, { status: 404 });
    }

    const references = await client.query<{
      has_products: boolean;
      has_promotions: boolean;
    }>(
      `
      SELECT
        EXISTS (SELECT 1 FROM products WHERE category_id = $1) AS has_products,
        EXISTS (SELECT 1 FROM promotions WHERE category_id = $1) AS has_promotions
      `,
      [id]
    );

    if (references.rows[0]?.has_products || references.rows[0]?.has_promotions) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          ok: false,
          error: "Move this category's products and remove its promotions before permanently deleting it.",
        },
        { status: 409 }
      );
    }

    await client.query("DELETE FROM categories WHERE id = $1", [id]);
    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      ok: true,
      message: "Category permanently deleted successfully",
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Admin category delete rollback failed:", rollbackError);
      }
    }

    if (typeof error === "object" && error !== null && "code" in error && error.code === "23503") {
      return NextResponse.json(
        { ok: false, error: "This category is still in use and cannot be permanently deleted." },
        { status: 409 }
      );
    }

    console.error("Admin category deletion error:", error);
    return NextResponse.json({ ok: false, error: "Unable to delete category" }, { status: 500 });
  } finally {
    client?.release();
  }
}
