import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import {
  requireAdmin,
  requireCustomer,
  requireCustomerOrAdmin,
} from "../middleware/authorize.js";

const router = Router();

router.get("/me", authenticate, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authenticated user retrieved.",
    data: { user: req.user },
  });
});

router.get("/customer", authenticate, requireCustomer, (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Customer access granted.",
    data: { role: "customer" },
  });
});

router.get("/admin", authenticate, requireAdmin, (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Admin access granted.",
    data: { role: "admin" },
  });
});

router.get("/any", authenticate, requireCustomerOrAdmin, (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Role access granted.",
    data: { role: _req.user.role },
  });
});

export default router;
