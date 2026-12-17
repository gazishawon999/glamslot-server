import { z } from "zod";
import { APPOINTMENT_TIME_SLOTS } from "../constants/appointment-slots.js";
import { APPOINTMENT_STATUSES } from "../models/appointment.model.js";
import { isRealCalendarDate, validateBookingDate } from "../utils/appointment-date.js";

const serviceIdSchema = z
  .string({ error: "A valid serviceId is required." })
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "A valid serviceId is required.");

const appointmentDateSchema = z
  .string({ error: "An appointment date is required." })
  .trim()
  .refine((value) => validateBookingDate(value) === null, {
    message:
      "Appointment date must be a valid YYYY-MM-DD date within the booking window.",
  });

const timeSlotSchema = z.enum(APPOINTMENT_TIME_SLOTS, {
  error: "Time slot must be one of the available appointment slots.",
});

export const createAppointmentSchema = z.strictObject({
  serviceId: serviceIdSchema,
  appointmentDate: appointmentDateSchema,
  timeSlot: timeSlotSchema,
  message: z
    .string()
    .trim()
    .max(500, "Message must be at most 500 characters.")
    .optional(),
});

export const appointmentSlotsQuerySchema = z.object({
  serviceId: serviceIdSchema,
  date: appointmentDateSchema,
});

const appointmentStatusFilterSchema = z.enum(APPOINTMENT_STATUSES, {
  error: "Status must be pending, confirmed, or cancelled.",
});

const paginationSchema = {
  page: z.coerce.number().int().min(1, "Page must be at least 1.").optional().default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, "Limit must be at least 1.")
    .max(50, "Limit must not exceed 50.")
    .optional()
    .default(10),
};

export const myAppointmentsQuerySchema = z.object({
  status: appointmentStatusFilterSchema.optional(),
  ...paginationSchema,
});

export const adminAppointmentsQuerySchema = z.object({
  status: appointmentStatusFilterSchema.optional(),
  date: z
    .string()
    .trim()
    .refine((value) => isRealCalendarDate(value), {
      message: "Date must be a valid YYYY-MM-DD date.",
    })
    .optional(),
  search: z
    .string()
    .trim()
    .max(100, "Search must be at most 100 characters.")
    .optional()
    .default(""),
  sort: z
    .enum(["newest", "oldest", "date_asc", "date_desc"], {
      error: "Sort must be newest, oldest, date_asc, or date_desc.",
    })
    .optional()
    .default("newest"),
  ...paginationSchema,
});
