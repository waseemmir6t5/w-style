
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import type { PoolClient } from "pg";

const updateStockSchema = z.object({
  variant_id: z.number().int().positive(),
  stock_qty: z.number().int().min(0).max(100000),
});

const createProductSchema = z.object({
  category_id: z.number().int().positive().nullable(),
  slug: z.string().trim().min(2).max(140)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(180),
  subtitle: z.string().trim().max(220).nullable().optional(),
  description: z.string().trim().min(5),
  fabric_info: z.string().trim().max(220).nullable().optional(),
  care_info: z.string().trim().max(220).nullable().optional(),
  price_pkr: z.number().int().positive(),
  compare_at_pkr: z.number().int().positive().nullable().optional(),
  badge: z.string().trim().max(40).nullable().optional(),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  images: z.array(
    z.object({
      url: z.string().url().max(2048),
      alt_text: z.string().trim().max(200).nullable().optional(),
    })
  ).default([]),
  variants: z.array(
    z.object({
      sku: z.string().trim().min(2).max(80),
      size: z.string().trim().min(1).max(30),
      color: z.string().trim().min(1).max(50),
      color_hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      stock_qty: z.number().int().min(0).max(100000),
    })
  ).min(1).max(100),
});

export async function GET() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const [productsRes, variantsRes] = await Promise.all([
      pool.query(
        `
        SELECT
          p.id,
          p.category_id,
          c.slug AS category_slug,
          c.name AS category_name,
          p.slug,
          p.title,
          p.subtitle,
          p.description,
          p.fabric_info,
          p.care_info,
          p.price_pkr,
          p.compare_at_pkr,
          p.badge,
          p.is_featured,
          p.is_active,
          p.created_at,
          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', pi.id,
                  'url', pi.url,
                  'alt_text', pi.alt_text,
                  'sort_order', pi.sort_order
                )
                ORDER BY pi.sort_order ASC, pi.id ASC
              )
              FROM product_images pi
              WHERE pi.product_id = p.id
            ),
            '[]'::json
          ) AS images,
          COALESCE(
            (
              SELECT pi.url
              FROM product_images pi
              WHERE pi.product_id = p.id
              ORDER BY pi.sort_order ASC, pi.id ASC
              LIMIT 1
            ),
            c.image_url,
            '/images/suit-dusty-blue.svg'
          ) AS image_url
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        ORDER BY p.created_at DESC, p.id DESC
        `
      ),
      pool.query(
        `
        SELECT
          pv.id AS variant_id,
          pv.sku,
          pv.size,
          pv.color,
          pv.color_hex,
          pv.stock_qty,
          p.id AS product_id,
          p.slug,
          p.title,
          p.price_pkr,
          p.is_active,
          c.name AS category_name
        FROM product_variants pv
        JOIN products p ON p.id = pv.product_id
        LEFT JOIN categories c ON c.id = p.category_id
        ORDER BY p.title ASC, pv.sku ASC
        `
      ),
    ]);

    return NextResponse.json({
      ok: true,
      products: productsRes.rows,
      variants: variantsRes.rows,
    });
  } catch (error) {
    console.error("Admin products GET error:", error);

    return NextResponse.json(
      { ok: false, error: "Unable to load products" },
      { status: 500 }
    );
  }
}
export async function POST(req: NextRequest) {
  let client: PoolClient | null = null;
  let transactionStarted = false;

  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid product data",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Prevent duplicate variant combinations and SKUs.
    const skus = data.variants.map((variant) => variant.sku);
    const combinations = data.variants.map(
      (variant) => `${variant.size.toLowerCase()}::${variant.color.toLowerCase()}`
    );

    if (
      new Set(skus).size !== skus.length ||
      new Set(combinations).size !== combinations.length
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: "Duplicate SKU or size/color combination",
        },
        { status: 400 }
      );
    }

    if (
      data.compare_at_pkr !== undefined &&
      data.compare_at_pkr !== null &&
      data.compare_at_pkr <= data.price_pkr
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: "Compare-at price must be greater than selling price",
        },
        { status: 400 }
      );
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    if (data.category_id !== null) {
      const category = await client.query(
        "SELECT id FROM categories WHERE id = $1",
        [data.category_id]
      );

      if (category.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return NextResponse.json(
          { ok: false, error: "Category not found" },
          { status: 400 }
        );
      }
    }

    const productResult = await client.query(
      `
      INSERT INTO products (
        category_id, slug, title, subtitle, description,
        fabric_info, care_info, price_pkr, compare_at_pkr,
        badge, is_featured, is_active
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12
      )
      RETURNING id, slug, title
      `,
      [
        data.category_id,
        data.slug,
        data.title,
        data.subtitle ?? null,
        data.description,
        data.fabric_info ?? null,
        data.care_info ?? null,
        data.price_pkr,
        data.compare_at_pkr ?? null,
        data.badge ?? null,
        data.is_featured,
        data.is_active,
      ]
    );

    const product = productResult.rows[0];

    for (const [index, image] of data.images.entries()) {
      await client.query(
        `
        INSERT INTO product_images (
          product_id, url, alt_text, sort_order
        )
        VALUES ($1, $2, $3, $4)
        `,
        [
          product.id,
          image.url,
          image.alt_text ?? null,
          index,
        ]
      );
    }

    for (const variant of data.variants) {
      await client.query(
        `
        INSERT INTO product_variants (
          product_id, sku, size, color, color_hex, stock_qty
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [
          product.id,
          variant.sku,
          variant.size,
          variant.color,
          variant.color_hex,
          variant.stock_qty,
        ]
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      {
        ok: true,
        message: "Product created successfully",
        product,
      },
      { status: 201 }
    );
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Admin product creation error:", error);

    return NextResponse.json(
      { ok: false, error: "Unable to create product" },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const parsed = updateStockSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid variant_id or stock_qty" },
        { status: 400 }
      );
    }

    const updated = await pool.query(
      `
      UPDATE product_variants
      SET stock_qty = $1
      WHERE id = $2
      RETURNING id AS variant_id, sku, stock_qty
      `,
      [parsed.data.stock_qty, parsed.data.variant_id]
    );

    if ((updated.rowCount ?? 0) === 0) {
      return NextResponse.json(
        { ok: false, error: "Variant not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      variant: updated.rows[0],
    });
  } catch (error) {
    console.error("Admin stock update error:", error);

    return NextResponse.json(
      { ok: false, error: "Unable to update stock" },
      { status: 500 }
    );
  }
}



