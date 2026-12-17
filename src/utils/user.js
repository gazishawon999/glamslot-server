export const ROLES = ["customer", "admin"];

export const normalizeRole = (role) => (ROLES.includes(role) ? role : "customer");

export const normalizeBlocked = (value) => value === true;

export const toSafeUser = (record) => ({
  id: record.id,
  name: record.name ?? null,
  email: record.email ?? null,
  image: record.image ?? null,
  role: normalizeRole(record.role),
  isBlocked: normalizeBlocked(record.isBlocked),
});
