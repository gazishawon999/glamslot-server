import { env } from "../config/env.js";

const normalizeError = (err) => {
  if (err?.name === "ValidationError") {
    return {
      statusCode: 400,
      message: "Validation failed.",
      errors: Object.values(err.errors || {}).map((item) => ({
        field: item.path,
        message: item.message,
      })),
    };
  }

  if (err?.name === "CastError") {
    return {
      statusCode: 400,
      message: "Invalid resource identifier.",
      errors: [{ field: err.path, message: "Invalid value." }],
    };
  }

  if (err?.type === "entity.parse.failed") {
    return { statusCode: 400, message: "Invalid JSON request body.", errors: [] };
  }

  const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
  const isServerError = statusCode >= 500;
  const message = isServerError && env.isProduction
    ? "Something went wrong. Please try again."
    : err?.message || "Something went wrong. Please try again.";

  return {
    statusCode,
    message,
    errors: Array.isArray(err?.errors) ? err.errors : [],
  };
};

export const errorHandler = (err, req, res, _next) => {
  const { statusCode, message, errors } = normalizeError(err);

  if (!env.isProduction || statusCode >= 500) {
    const logPayload = {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      message: err?.message,
    };
    console.error("[error]", logPayload);
    if (!env.isProduction && err?.stack) {
      console.error(err.stack);
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors.length > 0 ? { errors } : {}),
  });
};
