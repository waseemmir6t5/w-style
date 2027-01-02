
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const storefrontPromoSchema = z
  .object({
    announcement_enabled: z.boolean(),
    announcement_message: z.string().trim().min(1).max(300),
    announcement_starts_at: z.string().datetime({ offset: true }).nullable(),
    announcement_ends_at: z.string().datetime({ offset: true }).nullable(),

    homepage_campaign_enabled: z.boolean(),
    homepage_campaign_title: z.string().trim().max(180).nullable(),
    homepage_campaign_message: z.string().trim().max(10000).nullable(),
    homepage_campaign_cta_label: z.string().trim().max(60).nullable(),
    homepage_campaign_cta_url: z.string().trim().max(300).nullable(),
    homepage_campaign_starts_at: z.string().datetime({ offset: true }).nullable(),
    homepage_campaign_ends_at: z.string().datetime({ offset: true }).nullable(),
  })
  .superRefine((data, ctx) => {
    if (
      data.announcement_starts_at &&
      data.announcement_ends_at &&
      new Date(data.announcement_ends_at).getTime() <=
        new Date(data.announcement_starts_at).getTime()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["announcement_ends_at"],
        message: "Announcement end must be after its start.",
      });
    }

    if (
      data.homepage_campaign_starts_at &&
      data.homepage_campaign_ends_at &&
      new Date(data.homepage_campaign_ends_at).getTime() <=
        new Date(data.homepage_campaign_starts_at).getTime()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["homepage_campaign_ends_at"],
        message: "Campaign end must be after its start.",
      });
    }

    if (
      data.homepage_campaign_enabled &&
      (!data.homepage_campaign_title || !data.homepage_campaign_message)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["homepage_campaign_title"],
        message: "An enabled campaign needs a title and message.",
      });
    }

    if (
      data.homepage_campaign_cta_url &&
      !(
        (data.homepage_campaign_cta_url.startsWith("/") &&
          !data.homepage_campaign_cta_url.startsWith("//") &&
          !data.homepage_campaign_cta_url.includes("\\"))
        || /^https:\/\/[^\s]+$/i.test(data.homepage_campaign_cta_url)
      )
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["homepage_campaign_cta_url"],
        message: "CTA URL must be a local path or HTTPS URL.",
      });
    }
  });

async function requireAdmin() {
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

  return null;
}

// GET: Read announcement and homepage campaign settings
export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const result = await pool.query(
      `
      SELECT
        id,
        announcement_enabled,
        announcement_message,
        announcement_starts_at,
        announcement_ends_at,
        homepage_campaign_enabled,
        homepage_campaign_title,
        homepage_campaign_message,
        homepage_campaign_cta_label,
        homepage_campaign_cta_url,
        homepage_campaign_starts_at,
        homepage_campaign_ends_at,
        updated_at
      FROM storefront_promo_settings
      WHERE id = 1
      LIMIT 1
      `
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { ok: false, error: "Storefront promotional settings not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Storefront promo GET failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not load storefront promotional settings." },
      { status: 500 }
    );
  }
}

// PATCH: Update announcement and homepage campaign
export async function PATCH(req: NextRequest) {
  const authError = await requireAdmin();
  if (authError) return authError;

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const parsed = storefrontPromoSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid promotional settings.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const result = await pool.query(
      `
      INSERT INTO storefront_promo_settings (
        id,
        announcement_enabled,
        announcement_message,
        announcement_starts_at,
        announcement_ends_at,
        homepage_campaign_enabled,
        homepage_campaign_title,
        homepage_campaign_message,
        homepage_campaign_cta_label,
        homepage_campaign_cta_url,
        homepage_campaign_starts_at,
        homepage_campaign_ends_at,
        updated_at
      )
      VALUES (
        1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW()
      )
      ON CONFLICT (id)
      DO UPDATE SET
        announcement_enabled = EXCLUDED.announcement_enabled,
        announcement_message = EXCLUDED.announcement_message,
        announcement_starts_at = EXCLUDED.announcement_starts_at,
        announcement_ends_at = EXCLUDED.announcement_ends_at,
        homepage_campaign_enabled = EXCLUDED.homepage_campaign_enabled,
        homepage_campaign_title = EXCLUDED.homepage_campaign_title,
        homepage_campaign_message = EXCLUDED.homepage_campaign_message,
        homepage_campaign_cta_label = EXCLUDED.homepage_campaign_cta_label,
        homepage_campaign_cta_url = EXCLUDED.homepage_campaign_cta_url,
        homepage_campaign_starts_at = EXCLUDED.homepage_campaign_starts_at,
        homepage_campaign_ends_at = EXCLUDED.homepage_campaign_ends_at,
        updated_at = NOW()
      RETURNING *
      `,
      [
        data.announcement_enabled,
        data.announcement_message,
        data.announcement_starts_at,
        data.announcement_ends_at,
        data.homepage_campaign_enabled,
        data.homepage_campaign_title,
        data.homepage_campaign_message,
        data.homepage_campaign_cta_label,
        data.homepage_campaign_cta_url,
        data.homepage_campaign_starts_at,
        data.homepage_campaign_ends_at,
      ]
    );

    return NextResponse.json({
      ok: true,
      message: "Storefront promotional settings updated successfully.",
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Storefront promo update failed:", error);

    return NextResponse.json(
      { ok: false, error: "Could not update promotional settings." },
      { status: 500 }
    );
  }
}
