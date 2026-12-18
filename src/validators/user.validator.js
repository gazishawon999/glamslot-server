import { z } from "zod";
import { ROLES } from "../utils/user.js";

export const updateProfileSchema = z
  .strictObject({
    name: z
      .string({ error: "Name must be text." })
      .trim()
      .min(1, "Name must be at least 1 character.")
      .max(80, "Name must be at most 80 characters.")
      .optional(),
    phone: z
      .union([
        z
          .string()
          .trim()
          .max(20, "Phone must be at most 20 characters.")
          .regex(/^\+?[0-9\s\-()]*$/, "Phone contains invalid characters."),
        z.null(),
      ])
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const blockStatusSchema = z.strictObject({
  isBlocked: z.boolean({ error: "isBlocked must be true or false." }),
});

export const adminUsersQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, "Search must be at most 100 characters.")
    .optional()
    .default(""),
  role: z
    .enum(ROLES, { error: "Role must be customer or admin." })
    .optional(),
  isBlocked: z
    .enum(["true", "false"], { error: "isBlocked must be true or false." })
    .optional(),
  page: z.coerce.number().int().min(1, "Page must be at least 1.").optional().default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, "Limit must be at least 1.")
    .max(50, "Limit must not exceed 50.")
    .optional()
    .default(10),
});
