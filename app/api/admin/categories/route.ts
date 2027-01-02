import { connection, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { safeImageUrlSchema } from "@/lib/schemas/image-url";

const createCategorySchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).nullable().optional(),
  image_url: safeImageUrlSchema.nullable().optional(),
  sort_order: z.number().int().min(0).max(100000).optional(),
});

export async function GET() {
  await connection();

  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "admin") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const result = await pool.query(
      `
      SELECT id, slug, name, description, image_url, sort_order, is_active
FROM categories
      ORDER BY sort_order ASC, name ASC
      `
    );

    return NextResponse.json({ ok: true, categories: result.rows });
  } catch (error) {
    console.error("Admin categories error:", error);
    return NextResponse.json({ ok: false, error: "Unable to load categories" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "admin") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid category data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const sortOrder = data.sort_order ?? (
      await pool.query<{ next_sort_order: number }>(
        "SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_sort_order FROM categories"
      )
    ).rows[0]?.next_sort_order ?? 1;

    const result = await pool.query(
      `
      INSERT INTO categories (slug, name, description, image_url, sort_order)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, slug, name, description, image_url, sort_order, is_active
      `,
      [
        data.slug,
        data.name,
        data.description ?? null,
        data.image_url ?? null,
        sortOrder,
      ]
    );

    return NextResponse.json({ ok: true, category: result.rows[0] }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return NextResponse.json(
        { ok: false, error: "A category with this URL slug already exists" },
        { status: 409 }
      );
    }
    console.error("Admin category creation error:", error);
    return NextResponse.json({ ok: false, error: "Unable to create category" }, { status: 500 });
  }
}
