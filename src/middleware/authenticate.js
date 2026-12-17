import { createRemoteJWKSet, jwtVerify } from "jose";
import { getAuth } from "../config/auth.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";
import { normalizeBlocked, normalizeRole } from "../utils/user.js";

const jwksUrl = new URL("/api/auth/jwks", env.betterAuthUrl);
const jwks = createRemoteJWKSet(jwksUrl);

const unauthorized = (message, field = "authorization") =>
  new AppError(message, 401, [{ field, message }]);

const assertRequiredClaims = (payload) => {
  if (typeof payload.sub !== "string" || payload.sub.length === 0) {
    throw unauthorized("Token is missing a valid subject claim.");
  }
  if (!["customer", "admin"].includes(payload.role)) {
    throw unauthorized("Token is missing a valid role claim.");
  }
  if (typeof payload.isBlocked !== "boolean") {
    throw unauthorized("Token is missing a valid blocked-status claim.");
  }
  if (typeof payload.email !== "string" || payload.email.length === 0) {
    throw unauthorized("Token is missing a valid email claim.");
  }
};

export const authenticate = async (req, _res, next) => {
  try {
    const header = req.get("authorization");

    if (!header || !/^Bearer\s+/i.test(header)) {
      throw unauthorized("A Bearer token is required.");
    }

    const token = header.replace(/^Bearer\s+/i, "").trim();

    if (!token || token.split(".").length !== 3) {
      throw unauthorized("Malformed Bearer token.");
    }

    let payload;

    try {
      ({ payload } = await jwtVerify(token, jwks, {
        issuer: env.authJwtIssuer,
        audience: env.authJwtAudience,
      }));
    } catch (error) {
      if (error?.code === "ERR_JWT_EXPIRED") {
        throw unauthorized("Token has expired.");
      }
      throw unauthorized("Invalid or unverifiable token.");
    }

    assertRequiredClaims(payload);

    const context = await getAuth().$context;
    const record = await context.internalAdapter.findUserById(payload.sub);

    if (!record) {
      throw unauthorized("The user for this token no longer exists.");
    }

    const role = normalizeRole(record.role);
    const isBlocked = normalizeBlocked(record.isBlocked);

    if (isBlocked) {
      throw new AppError("This account is blocked.", 403, [
        { field: "account", message: "This account is blocked." },
      ]);
    }

    req.user = {
      id: record.id,
      name: record.name ?? null,
      email: record.email ?? null,
      image: record.image ?? null,
      role,
      isBlocked: false,
    };

    next();
  } catch (error) {
    next(error);
  }
};
