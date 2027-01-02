import { z } from "zod";

export const reviewStatusSchema = z.enum(["pending", "published", "hidden"]);

export const reviewSubmissionSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(15).max(2000),
});

export const adminReviewUpdateSchema = z.object({
  review_id: z.number().int().positive(),
  status: reviewStatusSchema,
  admin_reply: z.string().trim().max(1000).nullable().optional(),
  moderation_note: z.string().trim().max(400).optional(),
});
