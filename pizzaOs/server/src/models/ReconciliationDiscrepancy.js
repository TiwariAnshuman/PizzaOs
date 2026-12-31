import mongoose from "mongoose";

const DISCREPANCY_TYPES = [
  "INVOICE_ARITHMETIC_MISMATCH",
  "INVOICE_SNAPSHOT_STATUS_INCONSISTENT",
  "PAYMENT_OVER_RECORDED",
  "PAYMENT_UNDER_RECORDED",
  "MISSING_PAYMENT_RECORDS",
  "PAYMENT_STATUS_MISMATCH",
  "DUPLICATE_PAYMENT",
  "REFUND_PAYMENT_MISMATCH",
  "REFUND_ORDER_MISMATCH",
  "OVER_REFUND",
];

const SEVERITY_VALUES = ["high", "medium"];

const DISCREPANCY_STATUSES = ["OPEN", "RESOLVED", "IGNORED"];

const reconciliationDiscrepancySchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant reference is required"],
      index: true,
    },
    issueKey: {
      type: String,
      required: [true, "Issue key is required"],
      trim: true,
    },
    discrepancyType: {
      type: String,
      enum: DISCREPANCY_TYPES,
      required: [true, "Discrepancy type is required"],
    },
    severity: {
      type: String,
      enum: SEVERITY_VALUES,
      required: [true, "Severity is required"],
    },
    status: {
      type: String,
      enum: DISCREPANCY_STATUSES,
      required: true,
      default: "OPEN",
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    context: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    relatedOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    relatedPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    relatedInvoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      default: null,
    },
    firstDetectedAt: {
      type: Date,
      default: Date.now,
    },
    lastDetectedAt: {
      type: Date,
      default: Date.now,
    },
    runCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolutionNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reconciliationDiscrepancySchema.index(
  { restaurantId: 1, issueKey: 1 },
  { unique: true }
);
reconciliationDiscrepancySchema.index({ restaurantId: 1, status: 1 });
reconciliationDiscrepancySchema.index({ restaurantId: 1, discrepancyType: 1 });
reconciliationDiscrepancySchema.index({ restaurantId: 1, relatedOrderId: 1 });

reconciliationDiscrepancySchema.statics.generateIssueKey = function generateIssueKey(
  discrepancyType,
  restaurantId,
  context = {}
) {
  const { orderId, invoiceId, transactionRef, idempotencyKey, paymentId } = context;
  let stableSegment;
  switch (discrepancyType) {
    case "MISSING_PAYMENT_RECORDS":
    case "PAYMENT_UNDER_RECORDED":
    case "PAYMENT_OVER_RECORDED":
    case "PAYMENT_STATUS_MISMATCH":
      stableSegment = `order:${orderId || ""}`;
      break;
    case "INVOICE_ARITHMETIC_MISMATCH":
    case "INVOICE_SNAPSHOT_STATUS_INCONSISTENT":
      stableSegment = `invoice:${invoiceId || ""}`;
      break;
    case "DUPLICATE_PAYMENT":
      stableSegment = `paymentgroup:${orderId || ""}:${transactionRef || idempotencyKey || ""}`;
      break;
    case "REFUND_PAYMENT_MISMATCH":
    case "OVER_REFUND":
      stableSegment = `payment:${paymentId || ""}`;
      break;
    case "REFUND_ORDER_MISMATCH":
      stableSegment = `order:${orderId || ""}`;
      break;
    default:
      stableSegment = `order:${orderId || ""}:invoice:${invoiceId || ""}`;
  }
  return `${discrepancyType}:${restaurantId}:${stableSegment}`;
};

const ReconciliationDiscrepancy = mongoose.model(
  "ReconciliationDiscrepancy",
  reconciliationDiscrepancySchema
);

export const DISCREPANCY_TYPE_VALUES = DISCREPANCY_TYPES;
export const DISCREPANCY_SEVERITY_VALUES = SEVERITY_VALUES;
export const DISCREPANCY_STATUS_VALUES = DISCREPANCY_STATUSES;

export default ReconciliationDiscrepancy;
