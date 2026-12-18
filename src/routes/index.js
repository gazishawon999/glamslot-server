import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authTestRoutes from "./auth-test.routes.js";
import servicesRoutes from "./services.routes.js";
import adminServicesRoutes from "./admin-services.routes.js";
import uploadsRoutes from "./uploads.routes.js";
import appointmentsRoutes from "./appointments.routes.js";
import adminAppointmentsRoutes from "./admin-appointments.routes.js";
import usersRoutes from "./users.routes.js";
import adminUsersRoutes from "./admin-users.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import paymentsRoutes from "./payments.routes.js";
import adminTransactionsRoutes from "./admin-transactions.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth-test", authTestRoutes);
router.use("/services", servicesRoutes);
router.use("/admin/services", adminServicesRoutes);
router.use("/uploads", uploadsRoutes);
router.use("/appointments", appointmentsRoutes);
router.use("/admin/appointments", adminAppointmentsRoutes);
router.use("/users", usersRoutes);
router.use("/admin/users", adminUsersRoutes);
router.use("/", dashboardRoutes);
router.use("/payments", paymentsRoutes);
router.use("/admin/transactions", adminTransactionsRoutes);

export default router;
