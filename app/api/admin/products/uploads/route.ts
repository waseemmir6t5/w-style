
import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { getSessionUser } from "@/lib/auth";
import { fileTypeFromBuffer } from "file-type";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_REQUEST_SIZE = MAX_FILE_SIZE + 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    // Request size protection
    const contentLength = Number(
      req.headers.get("content-length") || 0
    );

    if (
      !Number.isFinite(contentLength) ||
      contentLength < 0 ||
      contentLength > MAX_REQUEST_SIZE
    ) {
      return NextResponse.json(
        { ok: false, error: "Upload request is too large or invalid" },
        { status: 413 }
      );
    }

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

    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      return NextResponse.json(
        { ok: false, error: "Cloudinary configuration is incomplete" },
        { status: 500 }
      );
    }

    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    const formData = await req.formData();
    const file = formData.get("file");
    const purpose = formData.get("purpose");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Please select an image" },
        { status: 400 }
      );
    }

    if (purpose !== null && purpose !== "product" && purpose !== "category") {
      return NextResponse.json(
        { ok: false, error: "Unsupported image purpose" },
        { status: 400 }
      );
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { ok: false, error: "Only JPG, PNG, WEBP and AVIF are allowed" },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { ok: false, error: "Image must be between 1 byte and 8 MB" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Verify actual image signature
    const detectedType = await fileTypeFromBuffer(buffer);

    if (
      !detectedType ||
      !allowedTypes.includes(detectedType.mime) ||
      detectedType.mime !== file.type
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid or unsupported image file" },
        { status: 400 }
      );
    }

    // Upload verified image to Cloudinary
    const image = await new Promise<{
      secure_url: string;
      public_id: string;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: purpose === "category" ? "w-style/categories" : "w-style/products",
          resource_type: "image",
        },
        (error, result) => {
          if (error || !result) {
            reject(error || new Error("Upload failed"));
            return;
          }

          resolve({
            secure_url: result.secure_url,
            public_id: result.public_id,
          });
        }
      );

      stream.end(buffer);
    });

    return NextResponse.json({ ok: true, image });
  } catch (error) {
    console.error("Product image upload error:", error);

    return NextResponse.json(
      { ok: false, error: "Image upload failed. Please try again." },
      { status: 500 }
    );
  }
}
