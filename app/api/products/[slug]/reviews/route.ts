import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { reviewSubmissionSchema } from "@/lib/product-reviews";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  try {
    const productResult = await pool.query<{ id: number }>(
      `SELECT p.id
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = $1
         AND p.is_active = TRUE
         AND (p.category_id IS NULL OR c.is_active = TRUE)
       LIMIT 1`,
      [slug]
    );
    const product = productResult.rows[0];
    if (!product) {
      return NextResponse.json(
        { ok: false, error: "Product not found." },
        { status: 404 }
      );
    }

    const [reviewsResult, summaryResult] = await Promise.all([
      pool.query(
        `SELECT id, rating, title, body, admin_reply, created_at
         FROM product_reviews
         WHERE product_id = $1 AND status = 'published'
         ORDER BY created_at DESC, id DESC
         LIMIT 100`,
        [product.id]
      ),
      pool.query<{ count: number; average_rating: string }>(
        `SELECT COUNT(*)::int AS count,
                COALESCE(AVG(rating), 0)::numeric(4,2)::text AS average_rating
         FROM product_reviews
         WHERE product_id = $1 AND status = 'published'`,
        [product.id]
      ),
    ]);

    const user = await getSessionUser();
    let eligibility: {
      can_review: boolean;
      reason: "sign_in" | "purchase_required" | "already_submitted" | "eligible";
      existing_status?: string;
    } = { can_review: false, reason: "sign_in" };

    if (user) {
      const [purchaseResult, existingResult] = await Promise.all([
        pool.query<{ order_id: number }>(
          `SELECT o.id AS order_id
           FROM orders o
           JOIN order_items oi ON oi.order_id = o.id
           JOIN product_variants pv ON pv.id = oi.variant_id
           WHERE o.user_id = $1
             AND o.status = 'delivered'
             AND pv.product_id = $2
           ORDER BY o.created_at DESC, o.id DESC
           LIMIT 1`,
          [user.id, product.id]
        ),
        pool.query<{ status: string }>(
          `SELECT status
           FROM product_reviews
           WHERE user_id = $1 AND product_id = $2
           LIMIT 1`,
          [user.id, product.id]
        ),
      ]);

      const existingReview = existingResult.rows[0];
      eligibility = existingReview
        ? {
            can_review: false,
            reason: "already_submitted",
            existing_status: existingReview.status,
          }
        : purchaseResult.rows[0]
          ? { can_review: true, reason: "eligible" }
          : { can_review: false, reason: "purchase_required" };
    }

    return NextResponse.json({
      ok: true,
      reviews: reviewsResult.rows,
      summary: {
        count: summaryResult.rows[0]?.count ?? 0,
        average_rating: Number(summaryResult.rows[0]?.average_rating ?? 0),
      },
      eligibility,
    });
  } catch (error) {
    console.error("Product reviews GET failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load product reviews." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sign in to submit a review." },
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

  const parsed = reviewSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Enter a rating and a review between 15 and 2,000 characters.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { slug } = await context.params;
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const productResult = await client.query<{ id: number }>(
      `SELECT p.id
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = $1
         AND p.is_active = TRUE
         AND (p.category_id IS NULL OR c.is_active = TRUE)
       LIMIT 1`,
      [slug]
    );
    const product = productResult.rows[0];
    if (!product) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { ok: false, error: "Product not found." },
        { status: 404 }
      );
    }

    const purchaseResult = await client.query<{ order_id: number }>(
      `SELECT o.id AS order_id
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       JOIN product_variants pv ON pv.id = oi.variant_id
       WHERE o.user_id = $1
         AND o.status = 'delivered'
         AND pv.product_id = $2
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT 1
       FOR SHARE OF o`,
      [user.id, product.id]
    );
    const purchase = purchaseResult.rows[0];
    if (!purchase) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        {
          ok: false,
          error: "A delivered order for this product is required to review it.",
        },
        { status: 403 }
      );
    }

    const reviewResult = await client.query<{ id: number; status: string }>(
      `INSERT INTO product_reviews
         (product_id, user_id, order_id, author_name, rating, title, body)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, status`,
      [
        product.id,
        user.id,
        purchase.order_id,
        user.name,
        parsed.data.rating,
        parsed.data.title || null,
        parsed.data.body,
      ]
    );
    const review = reviewResult.rows[0];

    await client.query(
      `INSERT INTO product_review_events
         (review_id, actor_user_id, event_type, to_status)
       VALUES ($1, $2, 'submitted', 'pending')`,
      [review.id, user.id]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      { ok: true, review: { id: review.id, status: review.status } },
      { status: 201 }
    );
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Product review rollback failed:", rollbackError);
      }
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json(
        { ok: false, error: "You have already submitted a review for this product." },
        { status: 409 }
      );
    }

    console.error("Product review creation failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not submit your review." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
