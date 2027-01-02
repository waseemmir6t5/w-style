import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

type StorefrontPromoRow = {
  announcement_enabled: boolean;
  announcement_message: string;
  announcement_starts_at: Date | string | null;
  announcement_ends_at: Date | string | null;
  homepage_campaign_enabled: boolean;
  homepage_campaign_title: string | null;
  homepage_campaign_message: string | null;
  homepage_campaign_cta_label: string | null;
  homepage_campaign_cta_url: string | null;
  homepage_campaign_starts_at: Date | string | null;
  homepage_campaign_ends_at: Date | string | null;
};

function isInSchedule(startsAt: Date | string | null, endsAt: Date | string | null, now: number) {
  const starts = startsAt ? new Date(startsAt).getTime() : null;
  const ends = endsAt ? new Date(endsAt).getTime() : null;
  return (starts === null || starts <= now) && (ends === null || ends > now);
}

export async function GET() {
  try {
    const result = await pool.query<StorefrontPromoRow>(
      `SELECT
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
         homepage_campaign_ends_at
       FROM storefront_promo_settings
       WHERE id = 1
       LIMIT 1`
    );
    const settings = result.rows[0];
    if (!settings) {
      return NextResponse.json(
        { ok: false, error: "Storefront campaign settings are not configured." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const now = Date.now();
    const announcement = settings.announcement_enabled &&
      isInSchedule(settings.announcement_starts_at, settings.announcement_ends_at, now)
      ? { message: settings.announcement_message }
      : null;
    const campaign = settings.homepage_campaign_enabled &&
      settings.homepage_campaign_title &&
      settings.homepage_campaign_message &&
      isInSchedule(settings.homepage_campaign_starts_at, settings.homepage_campaign_ends_at, now)
      ? {
          title: settings.homepage_campaign_title,
          message: settings.homepage_campaign_message,
          cta_label: settings.homepage_campaign_cta_label,
          cta_url: settings.homepage_campaign_cta_url,
        }
      : null;

    return NextResponse.json(
      { ok: true, announcement, campaign },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Public storefront promotion GET failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load storefront campaign settings." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
