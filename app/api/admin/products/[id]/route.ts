import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { updateProductSchema } from "@/lib/admin-product-schema";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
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

    const { id: rawId } = await context.params;
    const productId = Number(rawId);
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return NextResponse.json({ ok: false, error: "Invalid product ID" }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid product data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existingVariantIds = data.variants.flatMap((variant) =>
      variant.id === undefined ? [] : [variant.id]
    );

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
        return NextResponse.json({ ok: false, error: "Category not found" }, { status: 400 });
      }
    }

    const existingProduct = await client.query(
      `
      UPDATE products
      SET category_id = $1, slug = $2, title = $3, subtitle = $4,
          description = $5, fabric_info = $6, care_info = $7,
          price_pkr = $8, compare_at_pkr = $9, badge = $10,
          is_featured = $11, is_active = $12
      WHERE id = $13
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
        productId,
      ]
    );

    if (existingProduct.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
    }

    if (existingVariantIds.length > 0) {
      const ownedVariants = await client.query(
        "SELECT id FROM product_variants WHERE product_id = $1 AND id = ANY($2::int[])",
        [productId, existingVariantIds]
      );
      if (ownedVariants.rows.length !== existingVariantIds.length) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return NextResponse.json({ ok: false, error: "Invalid product variant" }, { status: 400 });
      }
    }

    await client.query("DELETE FROM product_images WHERE product_id = $1", [productId]);
    for (const [index, image] of data.images.entries()) {
      await client.query(
        "INSERT INTO product_images (product_id, url, alt_text, sort_order) VALUES ($1, $2, $3, $4)",
        [productId, image.url, image.alt_text ?? null, index]
      );
    }

    const linkedVariants = await client.query(
      `
      SELECT pv.id
      FROM product_variants pv
      INNER JOIN order_items oi ON oi.variant_id = pv.id
      WHERE pv.product_id = $1
        AND NOT (pv.id = ANY($2::int[]))
      LIMIT 1
      `,
      [productId, existingVariantIds]
    );

    if (linkedVariants.rowCount && linkedVariants.rowCount > 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        {
          ok: false,
          error: "A variant linked to order history cannot be removed. Keep it and set its stock to zero instead.",
        },
        { status: 409 }
      );
    }
    await client.query(
      "DELETE FROM product_variants WHERE product_id = $1 AND NOT (id = ANY($2::int[]))",
      [productId, existingVariantIds]
    );

    for (const variant of data.variants) {
      if (variant.id !== undefined) {
        await client.query(
          `
          UPDATE product_variants
          SET sku = $1, size = $2, color = $3, color_hex = $4, stock_qty = $5
          WHERE id = $6 AND product_id = $7
          `,
          [
            variant.sku,
            variant.size,
            variant.color,
            variant.color_hex,
            variant.stock_qty,
            variant.id,
            productId,
          ]
        );
      } else {
        await client.query(
          `
          INSERT INTO product_variants (product_id, sku, size, color, color_hex, stock_qty)
          VALUES ($1, $2, $3, $4, $5, $6)
          `,
          [
            productId,
            variant.sku,
            variant.size,
            variant.color,
            variant.color_hex,
            variant.stock_qty,
          ]
        );
      }
    }

    await client.query("COMMIT");
    transactionStarted = false;
    return NextResponse.json({ ok: true, message: "Product updated successfully", product: existingProduct.rows[0] });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Admin product update rollback failed:", rollbackError);
      }
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return NextResponse.json({ ok: false, error: "A product or variant with these details already exists" }, { status: 409 });
    }
    console.error("Admin product update error:", error);
    return NextResponse.json({ ok: false, error: "Unable to update product" }, { status: 500 });
  } finally {
    client?.release();
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const permanent = new URL(request.url).searchParams.get("permanent") === "true";

  if (!permanent) {
    try {
      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
      if (user.role !== "admin") {
        return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      }

      const { id: rawId } = await context.params;
      const productId = Number(rawId);
      if (!Number.isSafeInteger(productId) || productId <= 0) {
        return NextResponse.json({ ok: false, error: "Invalid product ID" }, { status: 400 });
      }

      const result = await pool.query(
        `
        UPDATE products
        SET is_active = FALSE
        WHERE id = $1
        RETURNING id, slug, title, is_active
        `,
        [productId]
      );

      if (result.rowCount === 0) {
        return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
      }

      return NextResponse.json({
        ok: true,
        message: "Product archived. Its record and order history are preserved.",
        product: result.rows[0],
      });
    } catch (error) {
      console.error("Admin product archive error:", error);
      return NextResponse.json({ ok: false, error: "Unable to archive product" }, { status: 500 });
    }
  }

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

    const { id: rawId } = await context.params;
    const productId = Number(rawId);
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return NextResponse.json({ ok: false, error: "Invalid product ID" }, { status: 400 });
    }

    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const product = await client.query(
      "SELECT id, title FROM products WHERE id = $1 FOR UPDATE",
      [productId]
    );

    if (product.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
    }

    await client.query("DELETE FROM product_images WHERE product_id = $1", [productId]);
    await client.query("DELETE FROM product_variants WHERE product_id = $1", [productId]);
    await client.query("DELETE FROM products WHERE id = $1", [productId]);

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      ok: true,
      message: "Product permanently deleted. Existing order snapshots were preserved."
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Permanent product deletion rollback failed:", rollbackError);
      }
    }

    if (typeof error === "object" && error !== null && "code" in error && error.code === "23503") {
      return NextResponse.json(
        { ok: false, error: "Permanent deletion blocked because another record depends on this product. Archive it instead." },
        { status: 409 }
      );
    }

    console.error("Admin permanent product deletion error:", error);
    return NextResponse.json({ ok: false, error: "Unable to permanently delete product" }, { status: 500 });
  } finally {
    client?.release();
  }
}
