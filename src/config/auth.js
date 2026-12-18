import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { env } from "./env.js";
import { authDb, authMongoClient } from "./auth-database.js";
import { getPasswordPolicyError } from "../utils/password-policy.js";
import { normalizeBlocked, normalizeRole } from "../utils/user.js";

const PRIVILEGED_FIELDS = ["role", "isBlocked"];
const PASSWORD_INPUT_FIELDS = ["password", "newPassword"];
const PASSWORD_SETTING_ROUTES = new Set([
  "/sign-up/email",
  "/reset-password",
  "/change-password",
  "/set-password",
]);
const PRIVILEGED_INPUT_ROUTES = new Set(["/sign-up/email", "/update-user"]);

const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value ?? {}, key);

const passwordPolicyPlugin = {
  id: "glamslot-password-policy",
  hooks: {
    before: [
      {
        matcher(context) {
          return PASSWORD_SETTING_ROUTES.has(context.path);
        },
        handler: createAuthMiddleware(async (ctx) => {
          const password = PASSWORD_INPUT_FIELDS
            .map((field) => ctx.body?.[field])
            .find((value) => typeof value === "string");
          const error = getPasswordPolicyError(password);

          if (error) {
            throw new APIError("BAD_REQUEST", {
              code: "PASSWORD_POLICY_VIOLATION",
              message: error,
            });
          }
        }),
      },
      {
        matcher(context) {
          return PRIVILEGED_INPUT_ROUTES.has(context.path);
        },
        handler: createAuthMiddleware(async (ctx) => {
          const attempted = PRIVILEGED_FIELDS.filter((field) => hasOwn(ctx.body, field));

          if (attempted.length > 0) {
            throw new APIError("BAD_REQUEST", {
              code: "PRIVILEGED_FIELDS_FORBIDDEN",
              message: `These fields are server-managed and cannot be set here: ${attempted.join(", ")}.`,
            });
          }
        }),
      },
    ],
  },
};

const adapterConfig = env.authDbTransactions ? { client: authMongoClient } : undefined;

const socialProviders = env.hasGoogleOAuth
  ? {
      google: {
        clientId: env.googleClientId,
        clientSecret: env.googleClientSecret,
        redirectURI: env.googleOAuthCallbackUrl,
      },
    }
  : {};

const createAuth = () => betterAuth({
  appName: env.appName,
  secret: env.betterAuthSecret,
  baseURL: env.betterAuthUrl,
  basePath: "/api/auth",
  trustedOrigins: [env.clientUrl, env.betterAuthUrl],
  database: mongodbAdapter(authDb, adapterConfig),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },
  socialProviders,
  user: {
    additionalFields: {
      role: {
        type: ["customer", "admin"],
        required: false,
        defaultValue: "customer",
        input: false,
        returned: true,
      },
      isBlocked: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
        returned: true,
      },
      phone: {
        type: "string",
        required: false,
        input: true,
        returned: true,
      },
    },
  },
  plugins: [
    jwt({
      jwt: {
        issuer: env.authJwtIssuer,
        audience: env.authJwtAudience,
        expirationTime: env.authJwtExpiresIn,
        definePayload: ({ user }) => ({
          email: user.email ?? null,
          name: user.name ?? null,
          image: user.image ?? null,
          role: normalizeRole(user.role),
          isBlocked: normalizeBlocked(user.isBlocked),
        }),
      },
    }),
    passwordPolicyPlugin,
  ],
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            role: "customer",
            isBlocked: false,
          },
        }),
      },
    },
  },
});

let authInstance = null;

export const getAuth = () => {
  authInstance ??= createAuth();
  return authInstance;
};

export const initAuth = () => getAuth();
