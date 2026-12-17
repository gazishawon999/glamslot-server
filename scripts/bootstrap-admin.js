import { timingSafeEqual } from "node:crypto";
import { getAuth } from "../src/config/auth.js";
import { env } from "../src/config/env.js";
import {
  connectAuthDatabase,
  disconnectAuthDatabase,
} from "../src/config/auth-database.js";
import { normalizeBlocked, normalizeRole } from "../src/utils/user.js";

const parseArgs = () => {
  const parsed = {};

  for (const arg of process.argv.slice(2)) {
    const match = /^--([^=]+)(?:=(.*))?$/.exec(arg);
    if (!match) continue;
    parsed[match[1]] = match[2] ?? "true";
  }

  return parsed;
};

const safeEqual = (left, right) => {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
};

const maskEmail = (email) => {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 1)}***@${domain}`;
};

const run = async () => {
  const args = parseArgs();
  const email = (args.email || process.env.ADMIN_BOOTSTRAP_EMAIL || "").trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A valid --email is required. This command never creates accounts.");
  }

  if (!env.adminBootstrapEmails.includes(email)) {
    throw new Error("That email is not in ADMIN_BOOTSTRAP_EMAILS. No changes were made.");
  }

  const configuredSecret = process.env.ADMIN_BOOTSTRAP_SECRET;

  if (configuredSecret && !safeEqual(args.secret, configuredSecret)) {
    throw new Error("The maintainer secret check failed. No changes were made.");
  }

  await connectAuthDatabase();
  const auth = getAuth();

  try {
    const context = await auth.$context;
    const record = await context.internalAdapter.findUserByEmail(email, {
      includeAccounts: true,
    });

    if (!record?.user) {
      throw new Error("No existing Better Auth user was found for that email. No account was created.");
    }

    if (record.user.email.toLowerCase() !== email) {
      throw new Error("The database email does not match the requested email. No changes were made.");
    }

    const before = {
      role: normalizeRole(record.user.role),
      isBlocked: normalizeBlocked(record.user.isBlocked),
      emailVerified: record.user.emailVerified === true,
    };

    console.log(
      `[bootstrap-admin] Existing account verified for ${maskEmail(email)} ` +
        `(role=${before.role}, isBlocked=${before.isBlocked}, emailVerified=${before.emailVerified}).`,
    );

    if (before.role === "admin" && !before.isBlocked) {
      console.log("[bootstrap-admin] Account is already an active admin; no changes were made.");
      return;
    }

    await context.internalAdapter.updateUser(record.user.id, {
      role: "admin",
      isBlocked: false,
    });

    const verified = await context.internalAdapter.findUserById(record.user.id);

    if (
      !verified ||
      normalizeRole(verified.role) !== "admin" ||
      normalizeBlocked(verified.isBlocked)
    ) {
      throw new Error("Post-update verification failed. Check the account state in MongoDB.");
    }

    console.log(`[bootstrap-admin] ${maskEmail(email)} is now an active admin.`);
  } finally {
    await disconnectAuthDatabase();
  }
};

run().catch((error) => {
  console.error(`[bootstrap-admin] ${error.message}`);
  process.exitCode = 1;
});
