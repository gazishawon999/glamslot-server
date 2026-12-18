import { Router } from "express";
import { getAuth } from "../config/auth.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  adminUsersQuerySchema,
  blockStatusSchema,
} from "../validators/user.validator.js";
import { buildPaginationMeta, getPagination } from "../utils/service-query.js";
import { normalizeRole } from "../utils/user.js";
import { toUserDto } from "../utils/user-dto.js";
import { AppError } from "../utils/app-error.js";

const router = Router();

router.use(authenticate, authorize("admin"));

const userNotFound = () => new AppError("User not found.", 404);

const getUsersContext = async () => (await getAuth().$context);

router.get("/", validate(adminUsersQuerySchema, "query"), async (req, res) => {
  const query = req.validated.query;
  const where = [];

  if (query.role) {
    where.push({ field: "role", operator: "eq", value: query.role });
  }
  if (query.isBlocked !== undefined) {
    where.push({ field: "isBlocked", operator: "eq", value: query.isBlocked === "true" });
  }
  if (query.search) {
    where.push({
      field: "name",
      operator: "contains",
      value: query.search,
      mode: "insensitive",
      connector: "OR",
    });
    where.push({
      field: "email",
      operator: "contains",
      value: query.search,
      mode: "insensitive",
      connector: "OR",
    });
  }

  const { skip, limit, page } = getPagination(query);
  const context = await getUsersContext();

  const [total, users] = await Promise.all([
    context.internalAdapter.countTotalUsers(where),
    context.internalAdapter.listUsers(limit, skip, { field: "createdAt", direction: "desc" }, where),
  ]);

  res.status(200).json({
    success: true,
    message: "Users retrieved successfully.",
    data: {
      users: users.map(toUserDto),
      pagination: buildPaginationMeta({ page, limit, total }),
    },
  });
});

router.patch("/:id/block-status", validate(blockStatusSchema, "body"), async (req, res) => {
  const { isBlocked } = req.validated.body;
  const context = await getUsersContext();

  const target = await context.internalAdapter.findUserById(req.params.id);
  if (!target) throw userNotFound();

  if (isBlocked && target.id === req.user.id) {
    throw new AppError("You cannot block your own account.", 409, [
      { field: "isBlocked", message: "You cannot block your own account." },
    ]);
  }

  if (normalizeRole(target.role) === "admin") {
    throw new AppError("Admin accounts cannot be modified through this endpoint.", 403, [
      { field: "role", message: "Admin accounts cannot be modified through this endpoint." },
    ]);
  }

  const updated = await context.internalAdapter.updateUser(target.id, { isBlocked });

  if (isBlocked) {
    await context.internalAdapter.deleteUserSessions(target.id);
  }

  res.status(200).json({
    success: true,
    message: isBlocked ? "User blocked successfully." : "User unblocked successfully.",
    data: { user: toUserDto(updated) },
  });
});

export default router;
