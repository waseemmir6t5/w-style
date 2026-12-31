import { z } from "zod";

export const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => {
    if (value.startsWith("/images/")) {
      try {
        const url = new URL(value, "https://w-style.invalid");
        return (
          url.origin === "https://w-style.invalid" &&
          url.pathname.startsWith("/images/")
        );
      } catch {
        return false;
      }
    }

    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        url.hostname === "res.cloudinary.com" &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  }, "Image URL must be a local /images path or a secure Cloudinary URL.");
