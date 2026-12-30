import mongoose from "mongoose";

const REFUND_TYPES = ["FULL", "PARTIAL"];
const REFUND_STATUSES = ["PENDING", "PROCESSING", "SUCCEEDED", "FAILED", "CANCELLED"];

const refundSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant reference is required"],
      index: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      required: [true, "Payment reference is required"],
      index: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "Order reference is required"],
      index: true,
    },
    refundNumber: {
      type: String,
      required: [true, "Refund number is required"],
      trim: true,
    },
    refundType: {
      type: String,
      enum: REFUND_TYPES,
      required: [true, "Refund type is required"],
    },
    amount: {
      type: Number,
      required: [true, "Refund amount is required"],
      min: [1, "Refund amount must be a positive integer in paise"],
    },
    currency: {
      type: String,
      default: "INR",
      uppercase: true,
      trim: true,
    },
    reason: {
      type: String,
      required: [true, "Refund reason is required"],
      trim: true,
      maxlength: 500,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    status: {
      type: String,
      enum: REFUND_STATUSES,
      default: "PENDING",
      index: true,
    },
    refundMethod: {
      type: String,
      trim: true,
      maxlength: 50,
      default: null,
    },
    externalRefundReference: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Initiating staff reference is required"],
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    processedAt: {
      type: Date,
      default: null,
    },
    failureReason: {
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
  { timestamps: true }
);

// Unique refund number per restaurant.
refundSchema.index(
  { restaurantId: 1, refundNumber: 1 },
  { unique: true }
);

// Restaurant-scoped payment queries.
refundSchema.index({ restaurantId: 1, paymentId: 1 });

// Restaurant-scoped order queries.
refundSchema.index({ restaurantId: 1, orderId: 1 });

// Restaurant-scoped status queries.
refundSchema.index({ restaurantId: 1, status: 1 });

// Restaurant-scoped time queries.
refundSchema.index({ restaurantId: 1, createdAt: -1 });

// Unique idempotency key per restaurant (when provided).
refundSchema.index(
  { restaurantId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } }
);

export const REFUND_TYPE_VALUES = REFUND_TYPES;
export const REFUND_STATUS_VALUES = REFUND_STATUSES;

const Refund = mongoose.model("Refund", refundSchema);

export default Refund;
