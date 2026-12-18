import { normalizeBlocked, normalizeRole } from "./user.js";

export const toUserDto = (record) => ({
  id: record.id ?? record._id?.toString() ?? null,
  name: record.name ?? null,
  email: record.email ?? null,
  image: record.image ?? null,
  phone: record.phone ?? null,
  role: normalizeRole(record.role),
  isBlocked: normalizeBlocked(record.isBlocked),
  emailVerified: record.emailVerified === true,
  createdAt: record.createdAt ?? null,
  updatedAt: record.updatedAt ?? null,
});
