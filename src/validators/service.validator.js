import { z } from "zod";
import { SERVICE_STATUSES } from "../models/service.model.js";

const statusSchema = z.enum(SERVICE_STATUSES, {
  error: "Status must be active or inactive.",
});

const priceSchema = z.coerce
  .number({ error: "Price must be a number." })
  .finite("Price must be a number.")
  .positive("Price must be greater than zero.");

const durationSchema = z.coerce
  .number({ error: "Duration must be a number." })
  .int("Duration must be a whole number of minutes.")
  .min(1, "Duration must be at least 1 minute.")
  .max(1440, "Duration must not exceed 1440 minutes.");

const imageUrlSchema = z
  .string()
  .trim()
  .regex(/^https:\/\/i\.ibb\.co\/\S+$/, "Image must be an ImgBB-hosted upload.");

const nameSchema = z
  .string({ error: "Service name is required." })
  .trim()
  .min(2, "Service name must be at least 2 characters.")
  .max(80, "Service name must be at most 80 characters.");

const categorySchema = z
  .string({ error: "Category is required." })
  .trim()
  .min(1, "Category is required.")
  .max(60, "Category must be at most 60 characters.");

const descriptionSchema = z
  .string({ error: "Description is required." })
  .trim()
  .min(10, "Description must be at least 10 characters.")
  .max(2000, "Description must be at most 2000 characters.");

export const createServiceSchema = z.strictObject({
  name: nameSchema,
  category: categorySchema,
  description: descriptionSchema,
  price: priceSchema,
  durationMinutes: durationSchema,
  status: statusSchema.optional().default("active"),
  imageUrl: imageUrlSchema.optional(),
});

export const updateServiceSchema = z
  .strictObject({
    name: nameSchema.optional(),
    category: categorySchema.optional(),
    description: descriptionSchema.optional(),
    price: priceSchema.optional(),
    durationMinutes: durationSchema.optional(),
    status: statusSchema.optional(),
    imageUrl: imageUrlSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const updateServiceStatusSchema = z.strictObject({
  status: statusSchema,
});

const listQueryBase = {
  search: z.string().trim().max(100, "Search must be at most 100 characters.").optional().default(""),
  category: z.string().trim().max(60, "Category must be at most 60 characters.").optional(),
  sort: z
    .enum(["price_asc", "price_desc", "newest", "oldest"], {
      error: "Sort must be price_asc, price_desc, newest, or oldest.",
    })
    .optional()
    .default("newest"),
  page: z.coerce.number().int().min(1, "Page must be at least 1.").optional().default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, "Limit must be at least 1.")
    .max(50, "Limit must not exceed 50.")
    .optional()
    .default(12),
};

export const publicListQuerySchema = z.object(listQueryBase);

export const adminListQuerySchema = z.object({
  ...listQueryBase,
  status: statusSchema.optional(),
});
