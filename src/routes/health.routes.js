import { Router } from "express";
import { getDatabaseStatus, isDatabaseConnected } from "../config/database.js";

const router = Router();

router.get("/", (_req, res) => {
  const databaseConnected = isDatabaseConnected();
  const statusCode = databaseConnected ? 200 : 503;

  res.status(statusCode).json({
    success: databaseConnected,
    message: databaseConnected ? "GlamSlot API is healthy." : "GlamSlot API is running, but the database is unavailable.",
    data: {
      service: "glamslot-server",
      status: databaseConnected ? "ok" : "degraded",
      server: {
        available: true,
      },
      database: {
        connected: databaseConnected,
        state: getDatabaseStatus(),
      },
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
