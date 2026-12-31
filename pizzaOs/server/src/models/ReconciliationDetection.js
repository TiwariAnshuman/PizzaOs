import mongoose from "mongoose";

const reconciliationDetectionSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant reference is required"],
      index: true,
    },
    reconciliationRunId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FinancialReconciliation",
      required: [true, "Reconciliation run reference is required"],
      index: true,
    },
    discrepancyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ReconciliationDiscrepancy",
      required: [true, "Discrepancy reference is required"],
      index: true,
    },
    discrepancyType: {
      type: String,
      required: [true, "Discrepancy type is required"],
      trim: true,
    },
    detectedAt: {
      type: Date,
      default: Date.now,
    },
    amountsInvolved: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

reconciliationDetectionSchema.index(
  { restaurantId: 1, reconciliationRunId: 1, discrepancyId: 1 },
  { unique: true }
);

const ReconciliationDetection = mongoose.model(
  "ReconciliationDetection",
  reconciliationDetectionSchema
);

export default ReconciliationDetection;
