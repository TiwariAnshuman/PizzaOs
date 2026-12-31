import mongoose from "mongoose";

const RECONCILIATION_STATUSES = ["RUNNING", "COMPLETED", "FAILED"];

const financialReconciliationSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant reference is required"],
      index: true,
    },
    period: {
      startDate: {
        type: Date,
        required: [true, "Period start date is required"],
      },
      endDate: {
        type: Date,
        required: [true, "Period end date is required"],
      },
      timezone: {
        type: String,
        required: [true, "Period timezone is required"],
        trim: true,
      },
    },
    status: {
      type: String,
      enum: RECONCILIATION_STATUSES,
      required: true,
      default: "RUNNING",
    },
    summary: {
      type: Map,
      of: Number,
      default: {},
    },
    totals: {
      grossCollections: {
        type: Number,
        default: 0,
        min: 0,
      },
      successfulRefunds: {
        type: Number,
        default: 0,
        min: 0,
      },
      netPosition: {
        type: Number,
        default: 0,
      },
      totalOutstanding: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by user reference is required"],
    },
    completedAt: {
      type: Date,
      default: null,
    },
    failureReason: {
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

financialReconciliationSchema.index({ restaurantId: 1, createdAt: -1 });
financialReconciliationSchema.index({ restaurantId: 1, status: 1 });

const FinancialReconciliation = mongoose.model(
  "FinancialReconciliation",
  financialReconciliationSchema
);

export const RECONCILIATION_STATUS_VALUES = RECONCILIATION_STATUSES;

export default FinancialReconciliation;
