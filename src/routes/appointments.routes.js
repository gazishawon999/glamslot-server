import { Router } from "express";
import mongoose from "mongoose";
import { Appointment, toAppointmentDto } from "../models/appointment.model.js";
import { Service } from "../models/service.model.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  appointmentSlotsQuerySchema,
  createAppointmentSchema,
  myAppointmentsQuerySchema,
} from "../validators/appointment.validator.js";
import { buildPaginationMeta, getPagination } from "../utils/service-query.js";
import {
  APPOINTMENT_TIME_SLOTS,
  SALON_TIME_ZONE,
} from "../constants/appointment-slots.js";
import { ACTIVE_APPOINTMENT_STATUSES } from "../models/appointment.model.js";
import { AppError } from "../utils/app-error.js";

const router = Router();

const serviceNotFound = () => new AppError("Service not found.", 404);
const appointmentNotFound = () => new AppError("Appointment not found.", 404);
const slotTaken = () =>
  new AppError("This time slot is already booked for the selected service.", 409, [
    { field: "timeSlot", message: "This time slot is already booked for the selected service." },
  ]);

const findActiveServiceOr404 = async (serviceId) => {
  const service = await Service.findById(serviceId);
  if (!service || service.status !== "active") throw serviceNotFound();
  return service;
};

router.get(
  "/slots",
  authenticate,
  authorize("customer", "admin"),
  validate(appointmentSlotsQuerySchema, "query"),
  async (req, res) => {
    const { serviceId, date } = req.validated.query;

    await findActiveServiceOr404(serviceId);

    const booked = await Appointment.find({
      serviceId,
      appointmentDate: date,
      appointmentStatus: { $in: ACTIVE_APPOINTMENT_STATUSES },
    }).select("timeSlot");

    const bookedSlots = new Set(booked.map((entry) => entry.timeSlot));

    res.status(200).json({
      success: true,
      message: "Appointment slots retrieved successfully.",
      data: {
        serviceId,
        appointmentDate: date,
        timezone: SALON_TIME_ZONE,
        slots: APPOINTMENT_TIME_SLOTS.map((timeSlot) => ({
          timeSlot,
          available: !bookedSlots.has(timeSlot),
        })),
      },
    });
  },
);

router.get(
  "/my",
  authenticate,
  authorize("customer"),
  validate(myAppointmentsQuerySchema, "query"),
  async (req, res) => {
    const query = req.validated.query;
    const filter = { customerId: req.user.id };
    if (query.status) filter.appointmentStatus = query.status;
    const { skip, limit, page } = getPagination(query);

    const [total, appointments] = await Promise.all([
      Appointment.countDocuments(filter),
      Appointment.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    ]);

    res.status(200).json({
      success: true,
      message: "Appointments retrieved successfully.",
      data: {
        appointments: appointments.map(toAppointmentDto),
        pagination: buildPaginationMeta({ page, limit, total }),
      },
    });
  },
);

router.get("/my/:id", authenticate, authorize("customer"), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw appointmentNotFound();

  const appointment = await Appointment.findOne({
    _id: req.params.id,
    customerId: req.user.id,
  });
  if (!appointment) throw appointmentNotFound();

  res.status(200).json({
    success: true,
    message: "Appointment retrieved successfully.",
    data: { appointment: toAppointmentDto(appointment) },
  });
});

router.post(
  "/",
  authenticate,
  authorize("customer"),
  validate(createAppointmentSchema, "body"),
  async (req, res) => {
    const { serviceId, appointmentDate, timeSlot, message } = req.validated.body;

    const service = await findActiveServiceOr404(serviceId);

    const slotClash = await Appointment.exists({
      serviceId: service._id,
      appointmentDate,
      timeSlot,
      appointmentStatus: { $in: ACTIVE_APPOINTMENT_STATUSES },
    });
    if (slotClash) throw slotTaken();

    let appointment;
    try {
      appointment = await Appointment.create({
        customerId: req.user.id,
        customerName: req.user.name?.trim() || req.user.email,
        customerEmail: req.user.email,
        serviceId: service._id,
        serviceName: service.name,
        serviceCategory: service.category,
        servicePrice: service.price,
        serviceDurationMinutes: service.durationMinutes,
        serviceImageUrl: service.imageUrl,
        appointmentDate,
        timeSlot,
        message: message || undefined,
        appointmentStatus: "pending",
        paymentStatus: "unpaid",
      });
    } catch (error) {
      if (error?.code === 11000) throw slotTaken();
      throw error;
    }

    res.status(201).json({
      success: true,
      message: "Appointment booked successfully.",
      data: { appointment: toAppointmentDto(appointment) },
    });
  },
);

router.patch("/:id/cancel", authenticate, authorize("customer"), async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw appointmentNotFound();

  const existing = await Appointment.findOne({
    _id: id,
    customerId: req.user.id,
  }).select("_id");
  if (!existing) throw appointmentNotFound();

  const updated = await Appointment.findOneAndUpdate(
    { _id: id, customerId: req.user.id, appointmentStatus: "pending" },
    {
      $set: {
        appointmentStatus: "cancelled",
        cancelledBy: "customer",
        cancelledAt: new Date(),
      },
    },
    { new: true },
  );

  if (!updated) {
    throw new AppError("Only a pending appointment can be cancelled.", 409, [
      {
        field: "appointmentStatus",
        message: "Only a pending appointment can be cancelled.",
      },
    ]);
  }

  res.status(200).json({
    success: true,
    message: "Appointment cancelled successfully.",
    data: { appointment: toAppointmentDto(updated) },
  });
});

export default router;
