import mongoose from "mongoose";

const sequenceSchema = new mongoose.Schema(
  {
    _id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    orderCounter: {
      type: Number,
      default: 0,
      min: 0,
    },
    invoiceCounter: {
      type: Number,
      default: 0,
      min: 0,
    },
    refundCounter: {
      type: Number,
      default: 0,
      min: 0,
    },
    correctionCounter: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: false,
  }
);

const Sequence = mongoose.model("Sequence", sequenceSchema);

export default Sequence;
