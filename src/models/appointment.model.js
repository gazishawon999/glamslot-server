import mongoose from "mongoose";
import { APPOINTMENT_TIME_SLOTS } from "../constants/appointment-slots.js";

export const APPOINTMENT_STATUSES = ["pending", "confirmed", "cancelled"];
export const APPOINTMENT_PAYMENT_STATUSES = ["unpaid", "paid"];
export const ACTIVE_APPOINTMENT_STATUSES = ["pending", "confirmed"];

const appointmentSchema = new mongoose.Schema(
  {
    customerId: {
      type: String,
      required: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerEmail: {
      type: String,
      required: true,
      trim: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    serviceName: {
      type: String,
      required: true,
      trim: true,
    },
    serviceCategory: {
      type: String,
      required: true,
      trim: true,
    },
    servicePrice: {
      type: Number,
      required: true,
    },
    serviceDurationMinutes: {
      type: Number,
      required: true,
    },
    serviceImageUrl: {
      type: String,
      trim: true,
    },
    appointmentDate: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Appointment date must use YYYY-MM-DD format."],
    },
    timeSlot: {
      type: String,
      required: true,
      enum: APPOINTMENT_TIME_SLOTS,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    appointmentStatus: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: APPOINTMENT_PAYMENT_STATUSES,
      default: "unpaid",
    },
    cancelledBy: {
      type: String,
      enum: ["customer", "admin"],
    },
    confirmedAt: {
      type: Date,
    },
    cancelledAt: {
      type: Date,
    },
    paidAt: {
      type: Date,
    },
    stripeCheckoutSessionId: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true },
);

appointmentSchema.index({ customerId: 1, createdAt: -1 });
appointmentSchema.index({ appointmentStatus: 1, appointmentDate: 1 });
appointmentSchema.index({
  serviceId: 1,
  appointmentDate: 1,
  timeSlot: 1,
  appointmentStatus: 1,
});
appointmentSchema.index(
  { serviceId: 1, appointmentDate: 1, timeSlot: 1 },
  {
    unique: true,
    name: "uniq_active_appointment_slot",
    partialFilterExpression: {
      appointmentStatus: { $in: ACTIVE_APPOINTMENT_STATUSES },
    },
  },
);

export const Appointment = mongoose.model("Appointment", appointmentSchema);

export const toAppointmentDto = (appointment) => ({
  id: appointment._id.toString(),
  customerId: appointment.customerId,
  customerName: appointment.customerName,
  customerEmail: appointment.customerEmail,
  serviceId: appointment.serviceId.toString(),
  serviceName: appointment.serviceName,
  serviceCategory: appointment.serviceCategory,
  servicePrice: appointment.servicePrice,
  serviceDurationMinutes: appointment.serviceDurationMinutes,
  serviceImageUrl: appointment.serviceImageUrl ?? null,
  appointmentDate: appointment.appointmentDate,
  timeSlot: appointment.timeSlot,
  message: appointment.message ?? null,
  appointmentStatus: appointment.appointmentStatus,
  paymentStatus: appointment.paymentStatus,
  cancelledBy: appointment.cancelledBy ?? null,
  confirmedAt: appointment.confirmedAt ?? null,
  cancelledAt: appointment.cancelledAt ?? null,
  paidAt: appointment.paidAt ?? null,
  createdAt: appointment.createdAt,
  updatedAt: appointment.updatedAt,
});
