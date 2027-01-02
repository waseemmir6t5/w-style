import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import {
  adminReviewUpdateSchema,
  reviewStatusSchema,
} from "@/lib/product-reviews";

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }
  if (user.role !== "admin") {
    return {
      user: null,
      error: NextResponse.json(
        { ok: false, error: "Forbidden" },
        { status: 403 }
      ),
    };
  }
  return { user, error: null };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const requestedStatus = new URL(request.url).searchParams.get("status");
  const status = requestedStatus === "all" ? null : requestedStatus;
  if (status !== null && !reviewStatusSchema.safeParse(status).success) {
    return NextResponse.json(
      { ok: false, error: "Invalid review status filter." },
      { status: 400 }
    );
  }

  try {
    const result = await pool.query(
      `SELECT
         r.id, r.product_id, p.title AS product_title, p.slug AS product_slug,
         r.user_id, r.order_id, o.order_number, r.author_name,
         u.email AS author_email, r.rating, r.title, r.body, r.status,
         r.admin_reply, r.reviewed_at, r.created_at, r.updated_at
       FROM product_reviews r
       JOIN products p ON p.id = r.product_id
       LEFT JOIN users u ON u.id = r.user_id
       LEFT JOIN orders o ON o.id = r.order_id
       WHERE ($1::text IS NULL OR r.status = $1)
       ORDER BY
         CASE r.status WHEN 'pending' THEN 0 WHEN 'published' THEN 1 ELSE 2 END,
         r.created_at DESC, r.id DESC
       LIMIT 250`,
      [status]
    );

    return NextResponse.json({ ok: true, reviews: result.rows });
  } catch (error) {
    console.error("Admin product reviews GET failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load reviews." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!auth.user) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const parsed = adminReviewUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid review moderation details.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const currentResult = await client.query<{
      status: string;
      admin_reply: string | null;
    }>(
      `SELECT status, admin_reply
       FROM product_reviews
       WHERE id = $1
       FOR UPDATE`,
      [data.review_id]
    );
    const current = currentResult.rows[0];
    if (!current) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { ok: false, error: "Review not found." },
        { status: 404 }
      );
    }

    const hasReplyUpdate = data.admin_reply !== undefined;
    const nextReply = hasReplyUpdate
      ? data.admin_reply || null
      : current.admin_reply;
    const statusChanged = current.status !== data.status;
    const replyChanged = current.admin_reply !== nextReply;

    const updatedResult = await client.query(
      `UPDATE product_reviews
       SET status = $1,
           admin_reply = CASE WHEN $2::boolean THEN $3::varchar ELSE admin_reply END,
           reviewed_by = CASE WHEN $1 = 'pending' THEN NULL ELSE $4 END,
           reviewed_at = CASE WHEN $1 = 'pending' THEN NULL ELSE NOW() END,
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, status, admin_reply, reviewed_at, updated_at`,
      [
        data.status,
        hasReplyUpdate,
        nextReply,
        auth.user.id,
        data.review_id,
      ]
    );

    if (statusChanged || data.moderation_note) {
      await client.query(
        `INSERT INTO product_review_events
           (review_id, actor_user_id, event_type, from_status, to_status, note)
         VALUES ($1, $2, 'moderated', $3, $4, $5)`,
        [
          data.review_id,
          auth.user.id,
          current.status,
          data.status,
          data.moderation_note || null,
        ]
      );
    }

    if (replyChanged) {
      await client.query(
        `INSERT INTO product_review_events
           (review_id, actor_user_id, event_type, note)
         VALUES ($1, $2, 'replied', $3)`,
        [data.review_id, auth.user.id, "Store reply updated."]
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      ok: true,
      review: updatedResult.rows[0],
    });
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Admin review rollback failed:", rollbackError);
      }
    }
    console.error("Admin product review update failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update review." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
