import mongoose from "mongoose";

export const TRANSACTION_PAYMENT_STATUSES = ["paid"];

const transactionSchema = new mongoose.Schema(
  {
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
    },
    customerId: {
      type: String,
      required: true,
      trim: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    serviceName: {
      type: String,
      required: true,
      trim: true,
    },
    customerName: {
      type: String,
      trim: true,
    },
    customerEmail: {
      type: String,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: "Amount must be greater than zero.",
      },
    },
    currency: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z]{3}$/, "Currency must be a three-letter code."],
    },
    paymentStatus: {
      type: String,
      enum: TRANSACTION_PAYMENT_STATUSES,
      default: "paid",
    },
    stripeCheckoutSessionId: {
      type: String,
      required: true,
      trim: true,
    },
    stripePaymentIntentId: {
      type: String,
      trim: true,
    },
    stripeEventId: {
      type: String,
      required: true,
      trim: true,
    },
    paidAt: {
      type: Date,
      required: true,
    },
    needsReconciliation: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

transactionSchema.index({ stripeEventId: 1 }, { unique: true, name: "uniq_stripe_event" });
transactionSchema.index(
  { stripeCheckoutSessionId: 1 },
  { unique: true, name: "uniq_stripe_checkout_session" },
);
transactionSchema.index({ customerId: 1, createdAt: -1 });
transactionSchema.index({ appointmentId: 1 });

export const Transaction = mongoose.model("Transaction", transactionSchema);

export const toTransactionDto = (transaction) => ({
  id: transaction._id.toString(),
  appointmentId: transaction.appointmentId.toString(),
  customerId: transaction.customerId,
  customerName: transaction.customerName ?? null,
  customerEmail: transaction.customerEmail ?? null,
  serviceId: transaction.serviceId.toString(),
  serviceName: transaction.serviceName,
  amount: transaction.amount,
  currency: transaction.currency,
  paymentStatus: transaction.paymentStatus,
  stripeCheckoutSessionId: transaction.stripeCheckoutSessionId,
  stripePaymentIntentId: transaction.stripePaymentIntentId ?? null,
  paidAt: transaction.paidAt,
  needsReconciliation: transaction.needsReconciliation === true,
  createdAt: transaction.createdAt,
  updatedAt: transaction.updatedAt,
});
