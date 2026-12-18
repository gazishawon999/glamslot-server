import dotenv from "dotenv";

dotenv.config({ quiet: true });

const trim = (value) => (typeof value === "string" ? value.trim() : value);

const toNumber = (value, fallback) => {
  if (value === undefined || value === null || value === "") return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
};

const optional = (name, fallback = "") => trim(process.env[name]) || fallback;

const toBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === "") return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "off"].includes(normalized)) return false;
  return null;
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
const authDbTransactions = toBoolean(process.env.AUTH_DB_TRANSACTIONS, false);

if (!Number.isFinite(port) || port <= 0) {
  throw new Error("PORT must be a valid positive number.");
}

if (!Number.isFinite(rateLimitWindowMs) || rateLimitWindowMs <= 0) {
  throw new Error("RATE_LIMIT_WINDOW_MS must be a valid positive number.");
}

if (!Number.isFinite(rateLimitMax) || rateLimitMax <= 0) {
  throw new Error("RATE_LIMIT_MAX must be a valid positive number.");
}

if (authDbTransactions === null) {
  throw new Error("AUTH_DB_TRANSACTIONS must be true or false.");
}

const appName = required("APP_NAME");
const clientUrl = required("CLIENT_URL");
const serverUrl = required("SERVER_URL");
const mongodbUri = required("MONGODB_URI");
const mongodbDbName = required("MONGODB_DB_NAME");
const betterAuthSecret = required("BETTER_AUTH_SECRET");

if (betterAuthSecret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long.");
}
const betterAuthUrl = optional("BETTER_AUTH_URL", serverUrl);
const authJwtIssuer = optional("BETTER_AUTH_JWT_ISSUER", betterAuthUrl);
const authJwtAudience = optional("BETTER_AUTH_JWT_AUDIENCE", betterAuthUrl);
const authJwtExpiresIn = optional("BETTER_AUTH_JWT_EXPIRES_IN", "15m");
const googleClientId = optional("GOOGLE_CLIENT_ID");
const googleClientSecret = optional("GOOGLE_CLIENT_SECRET");
const googleOAuthCallbackUrl = optional(
  "GOOGLE_OAUTH_CALLBACK_URL",
  `${betterAuthUrl.replace(/\/$/, "")}/api/auth/callback/google`,
);
const imgbbApiKey = optional("IMGBB_API_KEY");
const imgbbUploadUrl = optional("IMGBB_UPLOAD_URL", "https://api.imgbb.com/1/upload");
const uploadMaxFileSizeMb = toNumber(process.env.UPLOAD_MAX_FILE_SIZE_MB, 5);

if (!Number.isFinite(uploadMaxFileSizeMb) || uploadMaxFileSizeMb <= 0) {
  throw new Error("UPLOAD_MAX_FILE_SIZE_MB must be a valid positive number.");
}

const stripeSecretKey = optional("STRIPE_SECRET_KEY");
const stripeWebhookSecret = optional("STRIPE_WEBHOOK_SECRET");
const stripeCurrency = optional("STRIPE_CURRENCY", "bdt").toLowerCase();

if (!/^[a-z]{3}$/.test(stripeCurrency)) {
  throw new Error("STRIPE_CURRENCY must be a three-letter currency code.");
}

const stripeSuccessUrl = optional(
  "STRIPE_SUCCESS_URL",
  `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
);
const stripeCancelUrl = optional("STRIPE_CANCEL_URL", `${clientUrl}/payment/cancel`);

const adminBootstrapEmails = optional("ADMIN_BOOTSTRAP_EMAILS")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port,
  appName,
  clientUrl,
  serverUrl,
  mongodbUri,
  mongodbDbName,
  rateLimitWindowMs,
  rateLimitMax,
  betterAuthSecret,
  betterAuthUrl,
  authJwtIssuer,
  authJwtAudience,
  authJwtExpiresIn,
  authDbTransactions,
  googleClientId,
  googleClientSecret,
  googleOAuthCallbackUrl,
  hasGoogleOAuth: Boolean(googleClientId && googleClientSecret),
  adminBootstrapEmails,
  hasAdminBootstrapSecret: Boolean(optional("ADMIN_BOOTSTRAP_SECRET")),
  imgbbApiKey,
  imgbbUploadUrl,
  hasImgbb: Boolean(imgbbApiKey),
  uploadMaxFileSizeMb,
  uploadMaxFileSizeBytes: Math.floor(uploadMaxFileSizeMb * 1024 * 1024),
  stripeSecretKey,
  stripeWebhookSecret,
  hasStripe: Boolean(stripeSecretKey),
  hasStripeWebhook: Boolean(stripeWebhookSecret),
  stripeCurrency,
  stripeSuccessUrl,
  stripeCancelUrl,
};
