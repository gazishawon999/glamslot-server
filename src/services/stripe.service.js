import Stripe from "stripe";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const ZERO_DECIMAL_CURRENCIES = new Set([
  "bif",
  "clp",
  "djf",
  "gnf",
  "jpy",
  "kmf",
  "krw",
  "mga",
  "pyg",
  "rwf",
  "ugx",
  "vnd",
  "vuv",
  "xaf",
  "xof",
  "xpf",
]);

const THREE_DECIMAL_CURRENCIES = new Set(["bhd", "iqd", "jod", "kwd", "lyd", "omr", "tnb"]);

export const getMinorUnitFactor = (currency) => {
  if (ZERO_DECIMAL_CURRENCIES.has(currency)) return 1;
  if (THREE_DECIMAL_CURRENCIES.has(currency)) return 1000;
  return 100;
};

export const toMinorUnits = (amountMajor, currency) => {
  const amount = Number(amountMajor);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const minor = Math.round(amount * getMinorUnitFactor(currency));
  return minor > 0 ? minor : null;
};

let stripeClient = null;

export const getStripe = () => {
  if (!env.hasStripe) {
    throw new AppError("Payment service is not configured.", 503);
  }
  stripeClient ??= new Stripe(env.stripeSecretKey);
  return stripeClient;
};

export const providerUnavailable = () =>
  new AppError("Payment provider is unavailable.", 502);

export const verifyWebhookEvent = (rawBody, signature) => {
  if (!env.hasStripeWebhook) {
    throw new AppError("Payment webhook is not configured.", 503);
  }
  if (!rawBody || !signature) {
    throw new AppError("Invalid webhook signature.", 400);
  }

  try {
    return getStripe().webhooks.constructEvent(rawBody, signature, env.stripeWebhookSecret);
  } catch {
    throw new AppError("Invalid webhook signature.", 400);
  }
};

export const buildSuccessUrl = () => {
  const url = env.stripeSuccessUrl;
  if (url.includes("{CHECKOUT_SESSION_ID}")) return url;
  return `${url}${url.includes("?") ? "&" : "?"}session_id={CHECKOUT_SESSION_ID}`;
};
