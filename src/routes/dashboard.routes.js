import { Router } from "express";
import { getAuth } from "../config/auth.js";
import { Appointment } from "../models/appointment.model.js";
import { Transaction } from "../models/transaction.model.js";
import { Service } from "../models/service.model.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.get(
  "/dashboard/customer/stats",
  authenticate,
  authorize("customer"),
  async (req, res) => {
    const customerFilter = { customerId: req.user.id };

    const [total, pending, confirmed, cancelled] = await Promise.all([
      Appointment.countDocuments(customerFilter),
      Appointment.countDocuments({ ...customerFilter, appointmentStatus: "pending" }),
      Appointment.countDocuments({ ...customerFilter, appointmentStatus: "confirmed" }),
      Appointment.countDocuments({ ...customerFilter, appointmentStatus: "cancelled" }),
    ]);

    res.status(200).json({
      success: true,
      message: "Customer dashboard stats retrieved successfully.",
      data: { total, pending, confirmed, cancelled },
    });
  },
);

router.get("/admin/dashboard/stats", authenticate, authorize("admin"), async (req, res) => {
  const context = await getAuth().$context;

  const [
    totalCustomers,
    totalActiveServices,
    totalAppointments,
    pendingAppointments,
    confirmedAppointments,
    cancelledAppointments,
    successfulPayments,
  ] = await Promise.all([
    context.internalAdapter.countTotalUsers([
      { field: "role", operator: "eq", value: "customer" },
    ]),
    Service.countDocuments({ status: "active" }),
    Appointment.countDocuments({}),
    Appointment.countDocuments({ appointmentStatus: "pending" }),
    Appointment.countDocuments({ appointmentStatus: "confirmed" }),
    Appointment.countDocuments({ appointmentStatus: "cancelled" }),
    Transaction.countDocuments({ paymentStatus: "paid" }),
  ]);

  res.status(200).json({
    success: true,
    message: "Admin dashboard stats retrieved successfully.",
    data: {
      totalCustomers,
      totalActiveServices,
      totalAppointments,
      pendingAppointments,
      confirmedAppointments,
      cancelledAppointments,
      successfulPayments,
    },
  });
});

export default router;
