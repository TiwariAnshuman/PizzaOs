import mongoose from "mongoose";

const INVOICE_STATUSES = ["ISSUED", "VOIDED"];

const invoiceItemSchema = new mongoose.Schema(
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
      type: [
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
      ],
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
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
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
    invoiceNumber: {
      type: String,
      required: [true, "Invoice number is required"],
      trim: true,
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
    orderType: {
      type: String,
      enum: ["DINE_IN", "TAKEAWAY", "DELIVERY"],
      required: true,
    },
    orderItems: {
      type: [invoiceItemSchema],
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
    paymentStatusSnapshot: {
      type: String,
      enum: [
        "UNPAID",
        "PARTIALLY_PAID",
        "PAID",
        "REFUND_PENDING",
        "PARTIALLY_REFUNDED",
        "REFUNDED",
      ],
      default: "UNPAID",
    },
    totalPaidSnapshot: {
      type: Number,
      default: 0,
      min: 0,
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Issuing staff reference is required"],
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      default: "ISSUED",
    },
    voidReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    voidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    voidedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Unique invoice number per restaurant.
invoiceSchema.index(
  { restaurantId: 1, invoiceNumber: 1 },
  { unique: true }
);

// One invoice per order.
invoiceSchema.index(
  { restaurantId: 1, orderId: 1 },
  { unique: true }
);

// Restaurant-scoped time queries.
invoiceSchema.index({ restaurantId: 1, issuedAt: -1 });

// Restaurant-scoped status queries.
invoiceSchema.index({ restaurantId: 1, status: 1 });

export const INVOICE_STATUS_VALUES = INVOICE_STATUSES;

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;