import mongoose from "mongoose";

const CORRECTION_TYPES = ["METHOD", "TRANSACTION_REF", "NOTES"];

const paymentCorrectionSchema = new mongoose.Schema(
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
    correctionNumber: {
      type: String,
      required: [true, "Correction number is required"],
      trim: true,
    },
    correctionType: {
      type: String,
      enum: CORRECTION_TYPES,
      required: [true, "Correction type is required"],
    },
    fieldName: {
      type: String,
      required: [true, "Field name is required"],
      trim: true,
      maxlength: 100,
    },
    previousValue: {
      type: String,
      required: [true, "Previous value is required"],
      trim: true,
      maxlength: 500,
    },
    correctedValue: {
      type: String,
      required: [true, "Corrected value is required"],
      trim: true,
      maxlength: 500,
    },
    reason: {
      type: String,
      required: [true, "Correction reason is required"],
      trim: true,
      maxlength: 500,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    correctedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Correcting staff reference is required"],
    },
    correctedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Unique correction number per restaurant.
paymentCorrectionSchema.index(
  { restaurantId: 1, correctionNumber: 1 },
  { unique: true }
);

// Restaurant-scoped payment queries.
paymentCorrectionSchema.index({ restaurantId: 1, paymentId: 1 });

// Restaurant-scoped time queries.
paymentCorrectionSchema.index({ restaurantId: 1, createdAt: -1 });

export const CORRECTION_TYPE_VALUES = CORRECTION_TYPES;

const PaymentCorrection = mongoose.model("PaymentCorrection", paymentCorrectionSchema);

export default PaymentCorrection;
