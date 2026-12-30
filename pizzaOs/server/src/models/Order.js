import mongoose from "mongoose";

import { ORDER_STATUSES, ORDER_STATUS_VALUES, ORDER_TYPE_VALUES } from "../constants/orderConstants.js";

const selectedCustomizationSchema = new mongoose.Schema(
  {
    customizationGroupId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    groupName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    optionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    optionName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    additionalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MenuItem",
      required: true,
    },
    itemName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    basePrice: {
      type: Number,
      required: true,
      min: 0,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    selectedCustomizations: {
      type: [selectedCustomizationSchema],
      default: [],
    },
    customizationPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    itemTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    specialInstructions: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
  },
  { _id: true }
);

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    fromStatus: {
      type: String,
      default: null,
    },
    toStatus: {
      type: String,
      enum: ORDER_STATUS_VALUES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant reference is required"],
      index: true,
    },

    orderNumber: {
      type: String,
      required: true,
      trim: true,
    },

    orderType: {
      type: String,
      enum: ORDER_TYPE_VALUES,
      required: [true, "Order type is required"],
    },

    orderStatus: {
      type: String,
      enum: ORDER_STATUS_VALUES,
      default: ORDER_STATUSES.PENDING,
      required: true,
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    customerName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },

    customerPhone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: null,
    },

    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 100,
      default: null,
    },

    deliveryAddress: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    specialInstructions: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    orderItems: {
      type: [orderItemSchema],
      default: [],
    },

    subtotal: {
      type: Number,
      default: 0,
      min: 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Tax rate (%) applied at order time, snapshotted for historical/audit integrity.
    // null on orders created before this field was introduced (backward compatible).
    taxRate: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },

    deliveryCharge: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    currency: {
      type: String,
      default: "INR",
      uppercase: true,
      trim: true,
    },

    // Payment tracking (Phase 6.2).
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PARTIALLY_PAID", "PAID", "REFUND_PENDING", "PARTIALLY_REFUNDED", "REFUNDED"],
      default: "UNPAID",
    },

    totalPaid: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalRefunded: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Append-only status history (initial creation entry + each successful transition).
    // Clients cannot edit or delete history; the service only pushes new entries atomically.
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },

    // Dedicated lifecycle timestamps, set only when the corresponding transition succeeds.
    confirmedAt: { type: Date, default: null },
    preparingAt: { type: Date, default: null },
    readyAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Unique order number per restaurant.
orderSchema.index(
  { restaurantId: 1, orderNumber: 1 },
  { unique: true }
);

// Restaurant-scoped status and time queries.
orderSchema.index({ restaurantId: 1, orderStatus: 1, createdAt: -1 });

// Restaurant-scoped creation time queries.
orderSchema.index({ restaurantId: 1, createdAt: -1 });

// Restaurant-scoped createdBy queries.
orderSchema.index({ restaurantId: 1, createdBy: 1 });

// Restaurant-scoped order type queries.
orderSchema.index({ restaurantId: 1, orderType: 1 });

// Sort support for total/subtotal.
orderSchema.index({ restaurantId: 1, totalAmount: -1 });
orderSchema.index({ restaurantId: 1, subtotal: -1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
