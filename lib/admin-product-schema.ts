import { z } from "zod";
import { safeImageUrlSchema } from "@/lib/schemas/image-url";

const productFields = {
  category_id: z.number().int().positive().nullable(),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(180),
  subtitle: z.string().trim().max(220).nullable().optional(),
  description: z.string().trim().min(5),
  fabric_info: z.string().trim().max(220).nullable().optional(),
  care_info: z.string().trim().max(220).nullable().optional(),
  price_pkr: z.number().int().positive(),
  compare_at_pkr: z.number().int().positive().nullable().optional(),
  badge: z.string().trim().max(40).nullable().optional(),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  images: z.array(
    z.object({
      url: safeImageUrlSchema,
      alt_text: z.string().trim().max(200).nullable().optional(),
    })
  ).min(1),
};

const productVariantFields = {
  sku: z.string().trim().min(2).max(80),
  size: z.string().trim().min(1).max(30),
  color: z.string().trim().min(1).max(50),
  color_hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  stock_qty: z.number().int().min(0).max(100000),
};

const productVariantSchema = z.object(productVariantFields);

function validateProductVariants(
  data: { price_pkr: number; compare_at_pkr?: number | null; variants: Array<{ sku: string; size: string; color: string }> },
  context: z.RefinementCtx
) {
  if (data.compare_at_pkr != null && data.compare_at_pkr <= data.price_pkr) {
    context.addIssue({
      code: "custom",
      path: ["compare_at_pkr"],
      message: "Compare-at price must be greater than selling price",
    });
  }

  const skus = data.variants.map((variant) => variant.sku.toLowerCase());
  const combinations = data.variants.map(
    (variant) => `${variant.size.toLowerCase()}::${variant.color.toLowerCase()}`
  );

  if (new Set(skus).size !== skus.length) {
    context.addIssue({
      code: "custom",
      path: ["variants"],
      message: "Variant SKUs must be unique",
    });
  }

  if (new Set(combinations).size !== combinations.length) {
    context.addIssue({
      code: "custom",
      path: ["variants"],
      message: "Size and colour combinations must be unique",
    });
  }
}

export const createProductSchema = z.object({
  ...productFields,
  variants: z.array(productVariantSchema).min(1).max(100),
}).superRefine(validateProductVariants);

export const updateProductSchema = z.object({
  ...productFields,
  variants: z.array(
    productVariantSchema.extend({
      id: z.number().int().positive().optional(),
    })
  ).min(1).max(100),
}).superRefine((data, context) => {
  validateProductVariants(data, context);

  const ids = data.variants.flatMap((variant) => variant.id === undefined ? [] : [variant.id]);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({
      code: "custom",
      path: ["variants"],
      message: "A variant may only be included once",
    });
  }
});
