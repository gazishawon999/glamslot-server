import dotenv from "dotenv";

dotenv.config({ quiet: true });

const trim = (value) => (typeof value === "string" ? value.trim() : value);

const toNumber = (value, fallback) => {
  if (value === undefined || value === null || value === "") return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
};

const required = (name) => {
  const value = trim(process.env[name]);
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const nodeEnv = required("NODE_ENV");

if (!["development", "test", "production"].includes(nodeEnv)) {
  throw new Error("NODE_ENV must be development, test, or production.");
}

const port = toNumber(required("PORT"));
const rateLimitWindowMs = toNumber(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000);
const rateLimitMax = toNumber(process.env.RATE_LIMIT_MAX, 100);

if (!Number.isFinite(port) || port <= 0) {
  throw new Error("PORT must be a valid positive number.");
}

if (!Number.isFinite(rateLimitWindowMs) || rateLimitWindowMs <= 0) {
  throw new Error("RATE_LIMIT_WINDOW_MS must be a valid positive number.");
}

if (!Number.isFinite(rateLimitMax) || rateLimitMax <= 0) {
  throw new Error("RATE_LIMIT_MAX must be a valid positive number.");
}

export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port,
  appName: required("APP_NAME"),
  clientUrl: required("CLIENT_URL"),
  serverUrl: required("SERVER_URL"),
  mongodbUri: required("MONGODB_URI"),
  mongodbDbName: required("MONGODB_DB_NAME"),
  rateLimitWindowMs,
  rateLimitMax,
};
