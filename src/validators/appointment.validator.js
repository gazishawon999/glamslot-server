import { z } from "zod";
import { APPOINTMENT_TIME_SLOTS } from "../constants/appointment-slots.js";
import { validateBookingDate } from "../utils/appointment-date.js";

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
