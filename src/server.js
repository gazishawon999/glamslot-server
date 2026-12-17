import http from "node:http";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import {
  connectAuthDatabase,
  disconnectAuthDatabase,
} from "./config/auth-database.js";
import { initAuth } from "./config/auth.js";

let server;

const shutdown = async (signal, exitCode = 0) => {
  console.log(`[server] ${signal} received. Shutting down gracefully...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    await Promise.all([disconnectAuthDatabase(), disconnectDatabase()]);
    process.exit(exitCode);
  } catch (error) {
    console.error("[server] Graceful shutdown failed:", error.message);
    process.exit(1);
  }
};

const startServer = async () => {
  try {
    await connectDatabase();
    await connectAuthDatabase();
    initAuth();

    server = http.createServer(app);
    server.listen(env.port, () => {
      console.log(`[server] ${env.appName} listening on port ${env.port} (${env.nodeEnv})`);
    });

    server.on("error", (error) => {
      console.error("[server] Failed to start:", error.message);
      process.exit(1);
    });

    process.on("SIGINT", () => void shutdown("SIGINT"));
    process.on("SIGTERM", () => void shutdown("SIGTERM"));

    process.on("unhandledRejection", (reason) => {
      console.error("[server] Unhandled rejection:", reason);
      void shutdown("unhandledRejection", 1);
    });

    process.on("uncaughtException", (error) => {
      console.error("[server] Uncaught exception:", error);
      void shutdown("uncaughtException", 1);
    });
  } catch (error) {
    console.error("[server] Startup aborted because a database connection failed.");
    console.error("[server]", error.message);
    process.exit(1);
  }
};

void startServer();
