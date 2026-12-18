import { z } from "zod";

export const createCheckoutSessionSchema = z.strictObject({
  appointmentId: z
    .string({ error: "A valid appointmentId is required." })
    .trim()
    .regex(/^[0-9a-fA-F]{24}$/, "A valid appointmentId is required."),
});

export const adminTransactionsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, "Search must be at most 100 characters.")
    .optional()
    .default(""),
  page: z.coerce.number().int().min(1, "Page must be at least 1.").optional().default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, "Limit must be at least 1.")
    .max(50, "Limit must not exceed 50.")
    .optional()
    .default(10),
});
