import { randomUUID } from "node:crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { Appointment } from "../models/appointment.model.js";
import { Transaction } from "../models/transaction.model.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { createCheckoutSessionSchema } from "../validators/payment.validator.js";
import {
  buildSuccessUrl,
  getStripe,
  providerUnavailable,
  toMinorUnits,
  verifyWebhookEvent,
} from "../services/stripe.service.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const router = Router();

const appointmentNotFound = () => new AppError("Appointment not found.", 404);
const notEligible = () =>
  new AppError("This appointment is not eligible for payment.", 409, [
    { field: "appointmentStatus", message: "This appointment is not eligible for payment." },
  ]);
const checkoutInProgress = () =>
  new AppError("A checkout session is already in progress for this appointment.", 409, [
    { field: "paymentStatus", message: "A checkout session is already in progress for this appointment." },
  ]);

const STALE_CLAIM_MS = 5 * 60 * 1000;
const PENDING_CLAIM_PREFIX = "__pending__:";

const isRetryableStripeError = (error) =>
  error?.type === "StripeConnectionError" ||
  error?.type === "StripeAPIError" ||
  ["ECONNRESET", "ETIMEDOUT", "ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "EPIPE"].includes(
    error?.code ?? "",
  );

router.post(
  "/create-checkout-session",
  authenticate,
  authorize("customer"),
  validate(createCheckoutSessionSchema, "body"),
  async (req, res) => {
    const stripe = getStripe();
    const { appointmentId } = req.validated.body;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      customerId: req.user.id,
    });
    if (!appointment) throw appointmentNotFound();

    if (appointment.appointmentStatus !== "confirmed" || appointment.paymentStatus !== "unpaid") {
      throw notEligible();
    }

    const amountMinor = toMinorUnits(appointment.servicePrice, env.stripeCurrency);
    if (amountMinor === null) {
      throw new AppError("Invalid payment amount.", 400, [
        { field: "amount", message: "Invalid payment amount." },
      ]);
    }

    const existingSessionId = appointment.stripeCheckoutSessionId ?? null;

    let staleClaimToken = null;
    if (existingSessionId) {
      if (existingSessionId.startsWith("__pending__:")) {
        const claimAgeMs = appointment.updatedAt
          ? Date.now() - new Date(appointment.updatedAt).getTime()
          : Number.POSITIVE_INFINITY;
        if (claimAgeMs < STALE_CLAIM_MS) {
          throw checkoutInProgress();
        }
        staleClaimToken = existingSessionId;
      } else {
        let existingSession = null;
        try {
          existingSession = await stripe.checkout.sessions.retrieve(existingSessionId);
        } catch {
          existingSession = null;
        }

        if (existingSession?.status === "open" && existingSession.url) {
          return res.status(200).json({
            success: true,
            message: "Checkout session retrieved successfully.",
            data: { url: existingSession.url, sessionId: existingSession.id },
          });
        }

        if (existingSession?.status === "complete") {
          throw checkoutInProgress();
        }
      }
    }

    const claimToken = staleClaimToken ?? `__pending__:${randomUUID()}`;
    const claimFilter = {
      _id: appointment._id,
      customerId: req.user.id,
      appointmentStatus: "confirmed",
      paymentStatus: "unpaid",
    };
    if (staleClaimToken) {
      claimFilter.stripeCheckoutSessionId = staleClaimToken;
      claimFilter.updatedAt = { $lt: new Date(Date.now() - STALE_CLAIM_MS) };
    } else if (existingSessionId) {
      claimFilter.stripeCheckoutSessionId = existingSessionId;
    } else {
      claimFilter.$or = [
        { stripeCheckoutSessionId: null },
        { stripeCheckoutSessionId: { $exists: false } },
      ];
    }

    const claimed = await Appointment.findOneAndUpdate(
      claimFilter,
      { $set: { stripeCheckoutSessionId: claimToken } },
      { new: true },
    );

    if (!claimed) {
      const fresh = await Appointment.findById(appointment._id).select(
        "appointmentStatus paymentStatus stripeCheckoutSessionId",
      );
      if (!fresh || fresh.paymentStatus !== "unpaid" || fresh.appointmentStatus !== "confirmed") {
        throw notEligible();
      }
      throw checkoutInProgress();
    }

    const checkoutParams = {
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: env.stripeCurrency,
            unit_amount: amountMinor,
            product_data: { name: appointment.serviceName },
          },
        },
      ],
      success_url: buildSuccessUrl(),
      cancel_url: env.stripeCancelUrl,
      metadata: {
        appointmentId: appointment._id.toString(),
        customerId: req.user.id,
      },
    };
    const idempotencyOptions = { idempotencyKey: `glamslot-checkout-${claimToken}` };

    let session = null;
    let lastError = null;
    for (let attempt = 0; attempt < 2 && !session; attempt += 1) {
      try {
        session = await stripe.checkout.sessions.create(checkoutParams, idempotencyOptions);
      } catch (error) {
        lastError = error;
        if (!isRetryableStripeError(error)) break;
      }
    }

    if (!session) {
      if (!isRetryableStripeError(lastError)) {
        await Appointment.updateOne(
          { _id: appointment._id, stripeCheckoutSessionId: claimToken },
          { $set: { stripeCheckoutSessionId: null } },
        );
      }
      throw providerUnavailable();
    }

    await Appointment.updateOne(
      { _id: appointment._id, stripeCheckoutSessionId: claimToken },
      { $set: { stripeCheckoutSessionId: session.id } },
    );

    res.status(200).json({
      success: true,
      message: "Checkout session created successfully.",
      data: { url: session.url, sessionId: session.id },
    });
  },
);

router.get(
  "/checkout-session/:sessionId",
  authenticate,
  authorize("customer", "admin"),
  async (req, res) => {
    const appointment = await Appointment.findOne({
      stripeCheckoutSessionId: req.params.sessionId,
    });
    if (!appointment) {
      throw new AppError("Checkout session not found.", 404);
    }
    if (req.user.role === "customer" && appointment.customerId !== req.user.id) {
      throw new AppError("Checkout session not found.", 404);
    }

    let checkoutStatus = null;
    try {
      const session = await getStripe().checkout.sessions.retrieve(req.params.sessionId);
      checkoutStatus = session.status ?? null;
    } catch {
      checkoutStatus = null;
    }

    res.status(200).json({
      success: true,
      message: "Checkout session retrieved successfully.",
      data: {
        sessionId: req.params.sessionId,
        appointmentId: appointment._id.toString(),
        appointmentStatus: appointment.appointmentStatus,
        paymentStatus: appointment.paymentStatus,
        checkoutStatus,
      },
    });
  },
);

const handleCompletedSession = async (event) => {
  const session = event.data.object;

  if (session.mode !== "payment") return;

  const appointmentId = session.metadata?.appointmentId;
  if (!appointmentId || !mongoose.isValidObjectId(appointmentId)) return;

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) return;

  const expectedMinor = toMinorUnits(appointment.servicePrice, env.stripeCurrency);

  if (session.currency !== env.stripeCurrency) return;
  if (expectedMinor === null || session.amount_total !== expectedMinor) return;
  if (session.metadata?.customerId !== appointment.customerId) return;
  if (session.payment_status !== "paid") return;

  const paidAt = new Date();
  const transactionDoc = {
    appointmentId: appointment._id,
    customerId: appointment.customerId,
    serviceId: appointment.serviceId,
    serviceName: appointment.serviceName,
    customerName: appointment.customerName,
    customerEmail: appointment.customerEmail,
    amount: appointment.servicePrice,
    currency: env.stripeCurrency,
    paymentStatus: "paid",
    stripeCheckoutSessionId: session.id,
    stripePaymentIntentId:
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : (session.payment_intent?.id ?? null),
    stripeEventId: event.id,
    paidAt,
  };

  const dbSession = await mongoose.startSession();
  try {
    await dbSession.withTransaction(async () => {
      const existingByEvent = await Transaction.findOne({
        stripeEventId: event.id,
      }).session(dbSession);
      if (existingByEvent) return;

      const fresh = await Appointment.findById(appointment._id).session(dbSession);
      if (!fresh) return;

      if (fresh.appointmentStatus === "cancelled") {
        const existingBySession = await Transaction.findOne({
          stripeCheckoutSessionId: session.id,
        }).session(dbSession);
        if (!existingBySession) {
          await Transaction.create([{ ...transactionDoc, needsReconciliation: true }], {
            session: dbSession,
          });
        }
        return;
      }

      await Appointment.findOneAndUpdate(
        {
          _id: fresh._id,
          appointmentStatus: "confirmed",
          paymentStatus: "unpaid",
        },
        {
          $set: {
            paymentStatus: "paid",
            paidAt,
            stripeCheckoutSessionId: session.id,
          },
        },
        { new: true, session: dbSession },
      );

      const existingBySession = await Transaction.findOne({
        stripeCheckoutSessionId: session.id,
      }).session(dbSession);
      if (!existingBySession) {
        await Transaction.create([transactionDoc], { session: dbSession });
      }
    });
  } catch (error) {
    if (error?.code === 11000) return;
    throw error;
  } finally {
    await dbSession.endSession();
  }
};

const handleExpiredSession = async (event) => {
  const session = event.data.object;
  const appointmentId = session.metadata?.appointmentId;
  if (!appointmentId || !mongoose.isValidObjectId(appointmentId)) return;

  await Appointment.updateOne(
    { _id: appointmentId, stripeCheckoutSessionId: session.id },
    { $set: { stripeCheckoutSessionId: null } },
  );
};

router.post("/webhook", async (req, res, next) => {
  try {
    const event = verifyWebhookEvent(req.rawBody, req.get("stripe-signature"));

    if (event.type === "checkout.session.completed") {
      await handleCompletedSession(event);
    } else if (event.type === "checkout.session.expired") {
      await handleExpiredSession(event);
    }

    res.status(200).json({ received: true });
  } catch (error) {
    next(error);
  }
});

export default router;
