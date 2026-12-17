import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authTestRoutes from "./auth-test.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth-test", authTestRoutes);

export default router;
