import mongoose from "mongoose";

const PAYMENT_METHODS = ["CASH", "UPI", "CARD", "OTHER"];
const PAYMENT_STATUSES = ["PENDING", "COMPLETED", "FAILED"];

const paymentSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant reference is required"],
      index: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "Order reference is required"],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, "Payment amount is required"],
      min: [1, "Payment amount must be a positive integer in paise"],
    },

    totalRefunded: {
      type: Number,
      default: 0,
      min: 0,
    },

    pendingRefundTotal: {
      type: Number,
      default: 0,
      min: 0,
    },

    method: {
      type: String,
      enum: PAYMENT_METHODS,
      required: [true, "Payment method is required"],
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "COMPLETED",
    },
    transactionRef: {
      type: String,
      trim: true,
      default: null,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Recording staff reference is required"],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    idempotencyKey: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Restaurant-scoped order payment queries.
paymentSchema.index({ restaurantId: 1, orderId: 1 });

// Restaurant-scoped time queries.
paymentSchema.index({ restaurantId: 1, createdAt: -1 });

// Restaurant-scoped method + time queries.
paymentSchema.index({ restaurantId: 1, method: 1, createdAt: -1 });

// Unique idempotency key per restaurant (when provided).
paymentSchema.index(
  { restaurantId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } }
);
export const PAYMENT_STATUS_VALUES = PAYMENT_STATUSES;

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;