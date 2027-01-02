import assert from "node:assert/strict";
import test from "node:test";
import {
  adminReviewUpdateSchema,
  reviewSubmissionSchema,
} from "./product-reviews";

test("validates review ratings and trims customer text", () => {
  const parsed = reviewSubmissionSchema.safeParse({
    rating: 5,
    title: "  Great fabric  ",
    body: "  Comfortable fit and carefully made.  ",
  });

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.title, "Great fabric");
    assert.equal(parsed.data.body, "Comfortable fit and carefully made.");
  }

  assert.equal(reviewSubmissionSchema.safeParse({ rating: 6, body: "This review is long enough." }).success, false);
  assert.equal(reviewSubmissionSchema.safeParse({ rating: 4, body: "Too short" }).success, false);
});

test("validates admin moderation state and bounds reply/note fields", () => {
  assert.equal(adminReviewUpdateSchema.safeParse({
    review_id: 7,
    status: "published",
    admin_reply: "Thanks for your feedback.",
  }).success, true);

  assert.equal(adminReviewUpdateSchema.safeParse({
    review_id: 7,
    status: "deleted",
  }).success, false);
  assert.equal(adminReviewUpdateSchema.safeParse({
    review_id: 7,
    status: "hidden",
    moderation_note: "x".repeat(401),
  }).success, false);
});
