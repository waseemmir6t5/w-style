import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import {
  getGlbAnimationNames,
  isValidRunwayPreviewImage,
  isValidGlb,
  MAX_RUNWAY_PREVIEW_IMAGE_SIZE,
  parseRunwayMeasurementData,
  RUNWAY_ASSET_KINDS,
  RUNWAY_GENDERS,
  RUNWAY_SIZE_PROFILES,
} from "@/lib/runway-assets";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const MAX_REQUEST_SIZE = MAX_FILE_SIZE + MAX_RUNWAY_PREVIEW_IMAGE_SIZE + 1024 * 1024;

const metadataSchema = z.object({
  asset_kind: z.enum(RUNWAY_ASSET_KINDS),
  gender: z.enum(RUNWAY_GENDERS),
  size_profile: z.enum(RUNWAY_SIZE_PROFILES),
  product_variant_id: z.string().optional(),
  rights_confirmed: z.literal("true"),
  fit_review_confirmed: z.literal("true"),
  fit_review_reference: z.string().trim().min(3).max(240),
  display_name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).default(""),
  measurement_data: z.string().max(5000),
});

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

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return false;
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  return true;
}

function uploadCloudinaryBuffer(
  buffer: Buffer,
  resourceType: "raw" | "image",
  folder: string
) {
  const suffix = resourceType === "raw" ? ".glb" : "";
  const prefix = resourceType === "raw" ? "runway" : "runway-preview";
  return new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: resourceType,
        folder,
        public_id: `${prefix}-${randomUUID()}${suffix}`,
        overwrite: false,
      },
      (error, result) => {
        if (error || !result?.secure_url || !result.public_id) {
          reject(error || new Error("Cloudinary did not return an asset URL."));
          return;
        }
        resolve({ secure_url: result.secure_url, public_id: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

export async function GET() {
  const denied = await authorizeAdmin();
  if (denied) return denied;

  try {
    const result = await pool.query(
      `SELECT ra.id, ra.asset_kind, ra.gender, ra.size_profile,
              ra.product_variant_id, ra.asset_url, ra.original_file_name,
              ra.preview_image_url,
              ra.is_active, ra.created_at, ra.fit_review_reference,
              ra.display_name, ra.description, ra.measurement_data,
              ra.animation_names, ra.updated_at,
              pv.sku, pv.size, pv.color,
              p.title AS product_title
       FROM runway_assets ra
       LEFT JOIN product_variants pv ON pv.id = ra.product_variant_id
       LEFT JOIN products p ON p.id = pv.product_id
       ORDER BY ra.created_at DESC, ra.id DESC`
    );

    return NextResponse.json(
      { ok: true, assets: result.rows },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Admin Runway asset list error:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to load Runway assets. Confirm the Runway migration is applied." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (!Number.isFinite(contentLength) || contentLength < 0 || contentLength > MAX_REQUEST_SIZE) {
    return NextResponse.json(
      { ok: false, error: "Upload request is too large or invalid." },
      { status: 413 }
    );
  }

  const denied = await authorizeAdmin();
  if (denied) return denied;
  if (!isSameOriginRequest(req.headers)) {
    return NextResponse.json({ ok: false, error: "Same-origin request required." }, { status: 403 });
  }
  if (!configureCloudinary()) {
    return NextResponse.json(
      { ok: false, error: "Cloudinary configuration is incomplete." },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const parsed = metadataSchema.safeParse({
      asset_kind: formData.get("asset_kind"),
      gender: formData.get("gender"),
      size_profile: formData.get("size_profile") || undefined,
      product_variant_id: formData.get("product_variant_id") || undefined,
      rights_confirmed: formData.get("rights_confirmed"),
      fit_review_confirmed: formData.get("fit_review_confirmed"),
      fit_review_reference: formData.get("fit_review_reference"),
      display_name: formData.get("display_name"),
      description: formData.get("description") || "",
      measurement_data: formData.get("measurement_data") || "{}",
    });
    const file = formData.get("file");
    const previewImage = formData.get("preview_image");

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Choose an asset type and profile, add its name and fit-spec reference, and confirm usage rights and fit review." },
        { status: 400 }
      );
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "Select a GLB file." }, { status: 400 });
    }
    if (previewImage !== null && !(previewImage instanceof File)) {
      return NextResponse.json({ ok: false, error: "Preview image must be an uploaded image file." }, { status: 400 });
    }

    const data = parsed.data;
    let rawMeasurements: unknown;
    try {
      rawMeasurements = JSON.parse(data.measurement_data);
    } catch {
      return NextResponse.json({ ok: false, error: "Measurements must be valid JSON." }, { status: 400 });
    }
    const measurementData = parseRunwayMeasurementData(rawMeasurements);
    if (!measurementData) {
      return NextResponse.json(
        { ok: false, error: "Measurements must be a JSON object of positive numbers or short text values." },
        { status: 400 }
      );
    }
    if (data.asset_kind !== "animation" && Object.keys(measurementData).length === 0) {
      return NextResponse.json(
        { ok: false, error: "Provide at least one approved measurement for this model or variant." },
        { status: 400 }
      );
    }
    const needsVariant = data.asset_kind === "garment" || data.asset_kind === "accessory";
    const sizeProfile = data.size_profile;
    const variantId = needsVariant ? Number(data.product_variant_id) : undefined;
    if (
      (needsVariant && (!Number.isSafeInteger(variantId) || Number(variantId) <= 0)) ||
      (!needsVariant && data.product_variant_id)
    ) {
      return NextResponse.json(
        { ok: false, error: "Choose a profile for each asset and a catalog variant for garments/accessories only." },
        { status: 400 }
      );
    }
    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { ok: false, error: "GLB files must be between 1 byte and 50 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedType = await fileTypeFromBuffer(buffer);
    if (
      !isValidGlb(buffer) ||
      (detectedType && detectedType.mime !== "model/gltf-binary")
    ) {
      return NextResponse.json(
        { ok: false, error: "The uploaded file is not a valid GLB 2.0 model." },
        { status: 400 }
      );
    }
    let previewImageBuffer: Buffer | null = null;
    if (previewImage instanceof File) {
      if (previewImage.size === 0 || previewImage.size > MAX_RUNWAY_PREVIEW_IMAGE_SIZE) {
        return NextResponse.json(
          { ok: false, error: "Preview images must be between 1 byte and 8 MB." },
          { status: 400 }
        );
      }
      previewImageBuffer = Buffer.from(await previewImage.arrayBuffer());
      const imageType = await fileTypeFromBuffer(previewImageBuffer);
      if (!isValidRunwayPreviewImage(imageType?.mime, previewImage.size)) {
        return NextResponse.json(
          { ok: false, error: "Preview images must be JPEG, PNG, or WebP." },
          { status: 400 }
        );
      }
    }
    const animationNames = getGlbAnimationNames(buffer);
    if (data.asset_kind === "animation" && animationNames.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Animation assets must contain at least one named or playable glTF animation clip." },
        { status: 400 }
      );
    }

    if (variantId) {
      const variant = await pool.query(
        `SELECT pv.id, c.slug AS category_slug
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE pv.id = $1`,
        [variantId]
      );
      if (variant.rowCount === 0) {
        return NextResponse.json({ ok: false, error: "Catalog variant not found." }, { status: 404 });
      }
      const accessoryCategory = ["shoes", "bags", "watches", "accessories"]
        .includes(String(variant.rows[0].category_slug ?? "").toLowerCase());
      if (accessoryCategory !== (data.asset_kind === "accessory")) {
        return NextResponse.json(
          { ok: false, error: "Choose an asset type compatible with this product category." },
          { status: 400 }
        );
      }
    }

    let uploadedModel: { secure_url: string; public_id: string } | null = null;
    let uploadedPreview: { secure_url: string; public_id: string } | null = null;
    try {
      uploadedModel = await uploadCloudinaryBuffer(buffer, "raw", "w-style/runway");
      if (previewImageBuffer) {
        uploadedPreview = await uploadCloudinaryBuffer(
          previewImageBuffer,
          "image",
          "w-style/runway-previews"
        );
      }
      const saved = await pool.query(
        `INSERT INTO runway_assets
           (asset_kind, gender, size_profile, product_variant_id, asset_url,
            public_id, preview_image_url, preview_image_public_id,
            original_file_name, rights_confirmed, fit_review_confirmed,
            fit_review_reference, display_name, description, measurement_data,
            animation_names)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, TRUE, $10, $11, $12, $13::jsonb, $14)
         RETURNING id, asset_kind, gender, size_profile, product_variant_id,
                   asset_url, original_file_name, display_name, description,
                   preview_image_url, measurement_data, animation_names,
                   is_active, created_at, updated_at`,
        [
          data.asset_kind,
          data.gender,
          sizeProfile,
          variantId ?? null,
          uploadedModel.secure_url,
          uploadedModel.public_id,
          uploadedPreview?.secure_url ?? null,
          uploadedPreview?.public_id ?? null,
          file.name.slice(0, 180) || "runway-asset.glb",
          data.fit_review_reference,
          data.display_name,
          data.description,
          JSON.stringify(measurementData),
          animationNames,
        ]
      );

      return NextResponse.json({ ok: true, asset: saved.rows[0] }, { status: 201 });
    } catch (error) {
      const cleanup: Promise<unknown>[] = [];
      if (uploadedModel) {
        cleanup.push(cloudinary.uploader.destroy(uploadedModel.public_id, { resource_type: "raw" }));
      }
      if (uploadedPreview) {
        cleanup.push(cloudinary.uploader.destroy(uploadedPreview.public_id, { resource_type: "image" }));
      }
      const cleanupResults = await Promise.allSettled(cleanup);
      for (const result of cleanupResults) {
        if (result.status === "rejected") console.error("Runway upload compensation failed:", result.reason);
      }
      if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
        return NextResponse.json(
          { ok: false, error: "An active asset already exists for this profile or variant. Remove it before replacing." },
          { status: 409 }
        );
      }
      throw error;
    }
  } catch (error) {
    console.error("Admin Runway asset upload error:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to upload Runway asset." },
      { status: 500 }
    );
  }
}
