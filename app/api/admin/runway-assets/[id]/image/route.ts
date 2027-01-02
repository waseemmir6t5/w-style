import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import {
  isValidRunwayPreviewImage,
  MAX_RUNWAY_PREVIEW_IMAGE_SIZE,
} from "@/lib/runway-assets";

const MAX_REQUEST_SIZE = MAX_RUNWAY_PREVIEW_IMAGE_SIZE + 1024 * 1024;

async function authorizeAdmin() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  return null;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await authorizeAdmin();
  if (denied) return denied;
  if (!isSameOriginRequest(req.headers)) {
    return NextResponse.json({ ok: false, error: "Same-origin request required." }, { status: 403 });
  }

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (!Number.isFinite(contentLength) || contentLength < 0 || contentLength > MAX_REQUEST_SIZE) {
    return NextResponse.json({ ok: false, error: "Image upload request is too large or invalid." }, { status: 413 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, error: "Invalid asset ID." }, { status: 400 });
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ ok: false, error: "Cloudinary configuration is incomplete." }, { status: 503 });
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });

  try {
    const formData = await req.formData();
    const file = formData.get("preview_image");
    if (formData.get("rights_confirmed") !== "true") {
      return NextResponse.json({ ok: false, error: "Confirm permission to use this preview image." }, { status: 400 });
    }
    if (!(file instanceof File) || file.size === 0 || file.size > MAX_RUNWAY_PREVIEW_IMAGE_SIZE) {
      return NextResponse.json({ ok: false, error: "Choose a preview image up to 8 MB." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = await fileTypeFromBuffer(buffer);
    if (!isValidRunwayPreviewImage(detected?.mime, file.size)) {
      return NextResponse.json({ ok: false, error: "Preview images must be JPEG, PNG, or WebP." }, { status: 400 });
    }

    const current = await pool.query(
      "SELECT preview_image_public_id FROM runway_assets WHERE id = $1",
      [id]
    );
    if (current.rowCount === 0) {
      return NextResponse.json({ ok: false, error: "Runway asset not found." }, { status: 404 });
    }

    const uploaded = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: "image",
          folder: "w-style/runway-previews",
          public_id: `runway-preview-${randomUUID()}`,
          overwrite: false,
        },
        (error, result) => {
          if (error || !result?.secure_url || !result.public_id) {
            reject(error || new Error("Cloudinary did not return a preview image URL."));
            return;
          }
          resolve({ secure_url: result.secure_url, public_id: result.public_id });
        }
      );
      stream.end(buffer);
    });

    try {
      const saved = await pool.query(
        `UPDATE runway_assets
         SET preview_image_url = $1, preview_image_public_id = $2, updated_at = NOW()
         WHERE id = $3
         RETURNING preview_image_url`,
        [uploaded.secure_url, uploaded.public_id, id]
      );
      const oldPublicId: string | null = current.rows[0].preview_image_public_id;
      if (oldPublicId) {
        const oldImage = await cloudinary.uploader.destroy(oldPublicId, { resource_type: "image" });
        if (oldImage.result !== "ok" && oldImage.result !== "not found") {
          console.error("Runway preview replacement left an old Cloudinary image:", oldImage.result);
          return NextResponse.json({
            ok: true,
            preview_image_url: saved.rows[0].preview_image_url,
            warning: "New preview image saved, but the previous image could not be cleaned up.",
          });
        }
      }
      return NextResponse.json({ ok: true, preview_image_url: saved.rows[0].preview_image_url });
    } catch (error) {
      await cloudinary.uploader.destroy(uploaded.public_id, { resource_type: "image" })
        .catch((cleanupError: unknown) => console.error("Runway preview upload cleanup failed:", cleanupError));
      throw error;
    }
  } catch (error) {
    console.error("Admin Runway preview image error:", error);
    return NextResponse.json({ ok: false, error: "Unable to update Runway preview image." }, { status: 500 });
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

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ ok: false, error: "Cloudinary configuration is incomplete." }, { status: 503 });
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });

  try {
    const current = await pool.query(
      "SELECT preview_image_public_id FROM runway_assets WHERE id = $1",
      [id]
    );
    if (current.rowCount === 0) {
      return NextResponse.json({ ok: false, error: "Runway asset not found." }, { status: 404 });
    }
    const publicId: string | null = current.rows[0].preview_image_public_id;
    if (!publicId) return NextResponse.json({ ok: true });

    const deleted = await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
    if (deleted.result !== "ok" && deleted.result !== "not found") {
      throw new Error("Cloudinary did not confirm preview image deletion.");
    }
    await pool.query(
      "UPDATE runway_assets SET preview_image_url = NULL, preview_image_public_id = NULL, updated_at = NOW() WHERE id = $1",
      [id]
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin Runway preview image delete error:", error);
    return NextResponse.json({ ok: false, error: "Unable to remove the Runway preview image." }, { status: 500 });
  }
}
