import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import {
  parseRunwayMeasurementData,
  RUNWAY_GENDERS,
  RUNWAY_SIZE_PROFILES,
} from "@/lib/runway-assets";

const activeSchema = z.object({ is_active: z.boolean() }).strict();
const editSchema = z.object({
  display_name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000),
  gender: z.enum(RUNWAY_GENDERS),
  size_profile: z.enum(RUNWAY_SIZE_PROFILES),
  product_variant_id: z.number().int().positive().nullable(),
  measurement_data: z.unknown(),
  fit_review_reference: z.string().trim().min(3).max(240),
  fit_review_confirmed: z.literal(true),
  rights_confirmed: z.literal(true),
}).strict();

async function authorizeAdmin() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }
  return null;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await authorizeAdmin();
  if (denied) return denied;
  if (!isSameOriginRequest(req.headers)) {
    return NextResponse.json({ ok: false, error: "Same-origin request required." }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, error: "Invalid asset ID." }, { status: 400 });
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Request body must be valid JSON." }, { status: 400 });
    }

    const activeUpdate = activeSchema.safeParse(body);
    if (activeUpdate.success) {
      const result = await pool.query(
        "UPDATE runway_assets SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id, is_active",
        [activeUpdate.data.is_active, id]
      );
      if (result.rowCount === 0) {
        return NextResponse.json({ ok: false, error: "Runway asset not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, asset: result.rows[0] });
    }

    const edit = editSchema.safeParse(body);
    if (!edit.success) {
      return NextResponse.json(
        { ok: false, error: "Provide valid asset details, measurements, fit reference, and confirmations." },
        { status: 400 }
      );
    }

    const current = await pool.query(
      "SELECT asset_kind FROM runway_assets WHERE id = $1",
      [id]
    );
    if (current.rowCount === 0) {
      return NextResponse.json({ ok: false, error: "Runway asset not found." }, { status: 404 });
    }

    const assetKind = current.rows[0].asset_kind;
    const needsVariant = assetKind === "garment" || assetKind === "accessory";
    if (!needsVariant && edit.data.product_variant_id !== null) {
      return NextResponse.json(
        { ok: false, error: "Avatar and animation assets cannot be mapped to a product variant." },
        { status: 400 }
      );
    }
    if (needsVariant && edit.data.product_variant_id === null) {
      return NextResponse.json(
        { ok: false, error: "Garment/accessory assets require an exact product variant." },
        { status: 400 }
      );
    }

    const measurementData = parseRunwayMeasurementData(edit.data.measurement_data);
    if (!measurementData) {
      return NextResponse.json(
        { ok: false, error: "Measurements must be an object of positive numbers or short text values." },
        { status: 400 }
      );
    }
    if (assetKind !== "animation" && Object.keys(measurementData).length === 0) {
      return NextResponse.json({ ok: false, error: "Provide at least one approved measurement." }, { status: 400 });
    }

    if (needsVariant && edit.data.product_variant_id) {
      const variant = await pool.query(
        `SELECT pv.id, c.slug AS category_slug
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE pv.id = $1`,
        [edit.data.product_variant_id]
      );
      if (variant.rowCount === 0) {
        return NextResponse.json({ ok: false, error: "Catalog variant not found." }, { status: 404 });
      }
      const accessoryCategory = ["shoes", "bags", "watches", "accessories"]
        .includes(String(variant.rows[0].category_slug ?? "").toLowerCase());
      if (accessoryCategory !== (assetKind === "accessory")) {
        return NextResponse.json(
          { ok: false, error: "Choose an asset type compatible with this product category." },
          { status: 400 }
        );
      }
    }

    const result = await pool.query(
      `UPDATE runway_assets
       SET display_name = $1, description = $2, gender = $3, size_profile = $4,
           product_variant_id = $5, measurement_data = $6::jsonb,
           fit_review_reference = $7, fit_review_confirmed = TRUE,
           is_active = FALSE, updated_at = NOW()
       WHERE id = $8
       RETURNING id, is_active, updated_at`,
      [
        edit.data.display_name,
        edit.data.description,
        edit.data.gender,
        edit.data.size_profile,
        edit.data.product_variant_id,
        JSON.stringify(measurementData),
        edit.data.fit_review_reference,
        id,
      ]
    );
    return NextResponse.json({ ok: true, asset: result.rows[0] });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return NextResponse.json(
        { ok: false, error: "Another active asset already uses this profile or product variant." },
        { status: 409 }
      );
    }
    console.error("Admin Runway asset status update error:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to update Runway asset." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await authorizeAdmin();
  if (denied) return denied;
  if (!isSameOriginRequest(req.headers)) {
    return NextResponse.json({ ok: false, error: "Same-origin request required." }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, error: "Invalid asset ID." }, { status: 400 });
  }

  try {
    const asset = await pool.query(
      "SELECT public_id, preview_image_public_id FROM runway_assets WHERE id = $1",
      [id]
    );
    if (asset.rowCount === 0) {
      return NextResponse.json({ ok: false, error: "Runway asset not found." }, { status: 404 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { ok: false, error: "Cloudinary configuration is incomplete; asset was not deleted." },
        { status: 503 }
      );
    }
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });

    const deletion = await cloudinary.uploader.destroy(asset.rows[0].public_id, {
      resource_type: "raw",
    });
    if (deletion.result !== "ok" && deletion.result !== "not found") {
      throw new Error("Cloudinary did not confirm asset deletion.");
    }
    if (asset.rows[0].preview_image_public_id) {
      const imageDeletion = await cloudinary.uploader.destroy(
        asset.rows[0].preview_image_public_id,
        { resource_type: "image" }
      );
      if (imageDeletion.result !== "ok" && imageDeletion.result !== "not found") {
        throw new Error("Cloudinary did not confirm preview image deletion.");
      }
    }

    await pool.query("DELETE FROM runway_assets WHERE id = $1", [id]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin Runway asset delete error:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to delete Runway asset." },
      { status: 500 }
    );
  }
}
