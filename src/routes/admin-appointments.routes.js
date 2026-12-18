import { Router } from "express";
import mongoose from "mongoose";
import { Appointment, toAppointmentDto } from "../models/appointment.model.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { adminAppointmentsQuerySchema } from "../validators/appointment.validator.js";
import {
  buildPaginationMeta,
  escapeRegExp,
  getPagination,
} from "../utils/service-query.js";
import { AppError } from "../utils/app-error.js";

const router = Router();

router.use(authenticate, authorize("admin"));

const appointmentNotFound = () => new AppError("Appointment not found.", 404);

const ADMIN_SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  date_asc: { appointmentDate: 1, timeSlot: 1, _id: 1 },
  date_desc: { appointmentDate: -1, timeSlot: -1, _id: -1 },
};

const findAppointmentOr404 = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw appointmentNotFound();
  const appointment = await Appointment.findById(id);
  if (!appointment) throw appointmentNotFound();
  return appointment;
};

const transitionConflict = (message) =>
  new AppError(message, 409, [{ field: "appointmentStatus", message }]);

router.get("/", validate(adminAppointmentsQuerySchema, "query"), async (req, res) => {
  const query = req.validated.query;
  const filter = {};

  if (query.status) filter.appointmentStatus = query.status;
  if (query.date) filter.appointmentDate = query.date;
  if (query.search) {
    const pattern = new RegExp(escapeRegExp(query.search), "i");
    filter.$or = [
      { customerName: pattern },
      { customerEmail: pattern },
      { serviceName: pattern },
    ];
  }

  const { skip, limit, page } = getPagination(query);

  const [total, appointments] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.find(filter).sort(ADMIN_SORTS[query.sort]).skip(skip).limit(limit),
  ]);

  res.status(200).json({
    success: true,
    message: "Appointments retrieved successfully.",
    data: {
      appointments: appointments.map(toAppointmentDto),
      pagination: buildPaginationMeta({ page, limit, total }),
    },
  });
});

router.get("/:id", async (req, res) => {
  const appointment = await findAppointmentOr404(req.params.id);

  res.status(200).json({
    success: true,
    message: "Appointment retrieved successfully.",
    data: { appointment: toAppointmentDto(appointment) },
  });
});

router.patch("/:id/confirm", async (req, res) => {
  const { id } = req.params;
  await findAppointmentOr404(id);

  const updated = await Appointment.findOneAndUpdate(
    { _id: id, appointmentStatus: "pending" },
    {
      $set: {
        appointmentStatus: "confirmed",
        confirmedAt: new Date(),
      },
    },
    { new: true },
  );

  if (!updated) {
    throw transitionConflict("Only a pending appointment can be confirmed.");
  }

  res.status(200).json({
    success: true,
    message: "Appointment confirmed successfully.",
    data: { appointment: toAppointmentDto(updated) },
  });
});

router.patch("/:id/cancel", async (req, res) => {
  const { id } = req.params;
  await findAppointmentOr404(id);

  const updated = await Appointment.findOneAndUpdate(
    { _id: id, appointmentStatus: { $in: ["pending", "confirmed"] } },
    {
      $set: {
        appointmentStatus: "cancelled",
        cancelledBy: "admin",
        cancelledAt: new Date(),
      },
    },
    { new: true },
  );

  if (!updated) {
    throw transitionConflict("This appointment is already cancelled.");
  }

  res.status(200).json({
    success: true,
    message: "Appointment cancelled successfully.",
    data: { appointment: toAppointmentDto(updated) },
  });
});

export default router;
