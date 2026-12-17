import { AppError } from "../utils/app-error.js";
import { ROLES } from "../utils/user.js";

const flattenRoles = (values) => values.flat().filter((role) => ROLES.includes(role));

export const authorize = (...roles) => {
  const allowed = [...new Set(flattenRoles(roles))];

  if (allowed.length === 0) {
    throw new Error("authorize() requires at least one valid role.");
  }

  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError("Authentication is required.", 401, [
          { field: "authorization", message: "Authentication is required." },
        ]),
      );
    }

    if (req.user.isBlocked) {
      return next(
        new AppError("This account is blocked.", 403, [
          { field: "account", message: "This account is blocked." },
        ]),
      );
    }

    if (!allowed.includes(req.user.role)) {
      return next(
        new AppError("You do not have permission to access this resource.", 403, [
          { field: "role", message: `Required role: ${allowed.join(" or ")}.` },
        ]),
      );
    }

    return next();
  };
};

export const requireCustomer = authorize("customer");
export const requireAdmin = authorize("admin");
export const requireCustomerOrAdmin = authorize("customer", "admin");
