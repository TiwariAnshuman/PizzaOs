import mongoose from "mongoose";

import { Order, Payment, Sequence, Invoice, Refund, PaymentCorrection, Restaurant } from "../models/index.js";
import { INVOICE_STATUS_VALUES } from "../models/Invoice.js";
import { REFUND_STATUS_VALUES } from "../models/Refund.js";
import { CORRECTION_TYPE_VALUES } from "../models/PaymentCorrection.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateObjectId = (id, label = "ID") => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createError(`Invalid ${label}`, 400);
  }
};

const VALID_METHODS = ["CASH", "UPI", "CARD", "OTHER"];
const VALID_STATUSES = ["PENDING", "COMPLETED", "FAILED"];

const VALID_PAYMENT_STATUSES = [
  "UNPAID",
  "PARTIALLY_PAID",
  "PAID",
  "REFUND_PENDING",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
];

const calculatePaymentStatus = (totalPaid, totalAmount) => {
  if (totalPaid <= 0) return "UNPAID";
  if (totalPaid >= totalAmount) return "PAID";
  return "PARTIALLY_PAID";
};

// RECORD PAYMENT
export const recordPayment = async (restaurantId, data = {}) => {
  const {
    orderId,
    amount,
    method,
    transactionRef,
    notes,
    idempotencyKey,
  } = data;

  // Validate amount
  if (!Number.isInteger(amount) || amount <= 0) {
    throw createError("Amount must be a positive integer in paise", 400);
  }

  // Validate method
  if (!VALID_METHODS.includes(method)) {
    throw createError(
      `Invalid payment method. Allowed: ${VALID_METHODS.join(", ")}`,
      400
    );
  }

  // Validate orderId
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw createError("Invalid order ID", 400);
  }

  // Fetch order (restaurant-scoped)
  const order = await Order.findOne({
    _id: orderId,
    restaurantId,
  });

  if (!order) {
    throw createError("Order not found", 404);
  }

  // Check idempotency
  if (idempotencyKey) {
    const existing = await Payment.findOne({
      restaurantId,
      idempotencyKey,
    });
    if (existing) {
      return existing;
    }
  }

  // Calculate remaining payable amount
  const remaining = order.totalAmount - (order.totalPaid || 0);
  if (amount > remaining) {
    throw createError(
      `Payment amount (${amount}) exceeds remaining payable amount (${remaining})`,
      400
    );
  }

  // Create payment record first
  const payment = await Payment.create({
    restaurantId,
    orderId,
    amount,
    method,
    status: "COMPLETED",
    transactionRef: transactionRef ? String(transactionRef).trim() : null,
    recordedBy: data.recordedBy,
    notes: notes ? String(notes).trim() : null,
    idempotencyKey: idempotencyKey ? String(idempotencyKey).trim() : null,
  });

  // Atomically increment order totals with a guard condition that prevents
  // concurrent requests from overpaying. The condition ensures totalPaid before
  // increment leaves room for this amount. $inc is atomic at the document level.
  const newTotalPaid = (order.totalPaid || 0) + amount;
  const newPaymentStatus = calculatePaymentStatus(newTotalPaid, order.totalAmount);

  const updateResult = await Order.updateOne(
    {
      _id: orderId,
      restaurantId,
      totalPaid: { $lte: order.totalAmount - amount },
    },
    {
      $inc: { totalPaid: amount },
      $set: { paymentStatus: newPaymentStatus },
    }
  );

  // If no document matched, another concurrent request consumed the remaining
  // balance. Roll back the orphaned payment record and reject.
  if (updateResult.modifiedCount === 0) {
    await Payment.deleteOne({ _id: payment._id, restaurantId, orderId });
    throw createError(
      "Order balance already consumed by another payment",
      400
    );
  }

  return payment;
};

// LIST PAYMENTS
export const listPayments = async (restaurantId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20)
  );

  const filter = { restaurantId };

  if (query.orderId && mongoose.Types.ObjectId.isValid(query.orderId)) {
    filter.orderId = query.orderId;
  }

  if (query.method && VALID_METHODS.includes(query.method)) {
    filter.method = query.method;
  }

  if (query.status && VALID_STATUSES.includes(query.status)) {
    filter.status = query.status;
  }

  // Date range filter
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) {
      const fromDate = new Date(query.from);
      if (!isNaN(fromDate.getTime())) {
        filter.createdAt.$gte = fromDate;
      }
    }
    if (query.to) {
      const toDate = new Date(query.to);
      if (!isNaN(toDate.getTime())) {
        filter.createdAt.$lte = toDate;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  const skip = (page - 1) * limit;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate("recordedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  return {
    payments,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

// GET PAYMENT BY ID
export const getPaymentById = async (restaurantId, paymentId) => {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw createError("Invalid payment ID", 400);
  }

  const payment = await Payment.findOne({
    _id: paymentId,
    restaurantId,
  })
    .populate("recordedBy", "name email")
    .lean();

  if (!payment) {
    throw createError("Payment not found", 404);
  }

  if (payment.totalRefunded === undefined || payment.totalRefunded === null) {
    payment.totalRefunded = 0;
  }

  return payment;
};

// GET ORDER PAYMENTS
export const getOrderPayments = async (restaurantId, orderId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw createError("Invalid order ID", 400);
  }

  // Verify order exists and belongs to restaurant
  const order = await Order.findOne({
    _id: orderId,
    restaurantId,
  }).lean();

  if (!order) {
    throw createError("Order not found", 404);
  }

  const payments = await Payment.find({
    restaurantId,
    orderId,
  })
    .populate("recordedBy", "name email")
    .sort({ createdAt: -1 })
    .lean();

  return { order, payments };
};

// CALCULATE PAYMENT SUMMARY
export const calculatePaymentSummary = async (restaurantId, orderId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw createError("Invalid order ID", 400);
  }

  const order = await Order.findOne({
    _id: orderId,
    restaurantId,
  }).lean();

  if (!order) {
    throw createError("Order not found", 404);
  }

  const payments = await Payment.find({
    restaurantId,
    orderId,
    status: "COMPLETED",
  }).lean();

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const remaining = Math.max(0, order.totalAmount - totalPaid);

  return {
    orderId: order._id,
    orderNumber: order.orderNumber,
    totalAmount: order.totalAmount,
    totalPaid,
    totalRefunded: order.totalRefunded || 0,
    remaining,
    paymentStatus: order.paymentStatus,
    paymentCount: payments.length,
  };
};

// GENERATE INVOICE NUMBER (atomic counter: restaurant-slug-year-0001)
export const generateInvoiceNumber = async (restaurantId) => {
  validateObjectId(restaurantId, "restaurant ID");

  const restaurant = await Restaurant.findById(restaurantId).lean();
  if (!restaurant) {
    throw createError("Restaurant not found", 404);
  }

  const slug = String(restaurant.slug || "").trim();
  if (!slug) {
    throw createError("Restaurant slug is missing", 400);
  }

  const year = new Date().getFullYear();

  const sequence = await Sequence.findOneAndUpdate(
    { _id: restaurantId },
    { $inc: { invoiceCounter: 1 } },
    { upsert: true, returnDocument: "after" }
  );

  if (!sequence) {
    throw createError("Unable to generate invoice number", 500);
  }

  const padded = String(sequence.invoiceCounter).padStart(4, "0");

  return `${slug}-${year}-${padded}`;
};

// CREATE INVOICE
export const createInvoice = async (restaurantId, data = {}) => {
  const {
    orderId,
    issuedBy,
  } = data;

  validateObjectId(orderId, "order ID");
  validateObjectId(issuedBy, "issuedBy ID");

  // Verify order exists and belongs to restaurant
  const order = await Order.findOne({
    _id: orderId,
    restaurantId,
  }).lean();

  if (!order) {
    throw createError("Order not found", 404);
  }

  // Duplicate prevention: one invoice per order
  const existing = await Invoice.findOne({
    restaurantId,
    orderId,
  }).lean();

  if (existing) {
    throw createError("An invoice already exists for this order", 409);
  }

  // Generate invoice number atomically
  const invoiceNumber = await generateInvoiceNumber(restaurantId);

  // Snapshot customer details and line items from the order
  const orderItems = (order.orderItems || []).map((item) => ({
    menuItemId: item.menuItemId,
    itemName: item.itemName,
    quantity: item.quantity,
    basePrice: item.basePrice,
    unitPrice: item.unitPrice,
    selectedCustomizations: item.selectedCustomizations || [],
    customizationPrice: item.customizationPrice || 0,
    itemTotal: item.itemTotal,
    specialInstructions: item.specialInstructions || null,
  }));

  const invoice = await Invoice.create({
    restaurantId,
    orderId,
    invoiceNumber,
    customerName: order.customerName || null,
    customerPhone: order.customerPhone || null,
    customerEmail: order.customerEmail || null,
    orderType: order.orderType,
    orderItems,
    subtotal: order.subtotal || 0,
    discountAmount: order.discountAmount || 0,
    taxAmount: order.taxAmount || 0,
    taxRate: order.taxRate,
    deliveryCharge: order.deliveryCharge || 0,
    totalAmount: order.totalAmount || 0,
    currency: order.currency || "INR",
    paymentStatusSnapshot: order.paymentStatus || "UNPAID",
    totalPaidSnapshot: order.totalPaid || 0,
    issuedBy,
  });

  return invoice;
};

// LIST INVOICES
export const listInvoices = async (restaurantId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20)
  );

  const filter = { restaurantId };

  if (query.status && INVOICE_STATUS_VALUES.includes(query.status)) {
    filter.status = query.status;
  }

  if (query.paymentStatus && VALID_PAYMENT_STATUSES.includes(query.paymentStatus)) {
    filter.paymentStatusSnapshot = query.paymentStatus;
  }

  if (query.orderId && mongoose.Types.ObjectId.isValid(query.orderId)) {
    filter.orderId = query.orderId;
  }

  if (query.invoiceNumber) {
    filter.invoiceNumber = String(query.invoiceNumber).trim();
  }

  if (query.from || query.to) {
    filter.issuedAt = {};
    if (query.from) {
      const fromDate = new Date(query.from);
      if (!isNaN(fromDate.getTime())) {
        filter.issuedAt.$gte = fromDate;
      }
    }
    if (query.to) {
      const toDate = new Date(query.to);
      if (!isNaN(toDate.getTime())) {
        filter.issuedAt.$lte = toDate;
      }
    }
    if (Object.keys(filter.issuedAt).length === 0) {
      delete filter.issuedAt;
    }
  }

  const skip = (page - 1) * limit;

  const [invoices, total] = await Promise.all([
    Invoice.find(filter)
      .populate("issuedBy", "name email role")
      .sort({ issuedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Invoice.countDocuments(filter),
  ]);

  return {
    invoices,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

// GET INVOICE BY ID
export const getInvoiceById = async (restaurantId, invoiceId) => {
  if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
    throw createError("Invalid invoice ID", 400);
  }

  const invoice = await Invoice.findOne({
    _id: invoiceId,
    restaurantId,
  })
    .populate("issuedBy", "name email role")
    .lean();

  if (!invoice) {
    throw createError("Invoice not found", 404);
  }

  return invoice;
};

// GET INVOICE FOR PRINT (full detail for receipt/invoice view)
export const getInvoiceForPrint = async (restaurantId, invoiceId) => {
  const invoice = await getInvoiceById(restaurantId, invoiceId);

  // Attach order number for convenience
  const order = await Order.findOne({
    _id: invoice.orderId,
    restaurantId,
  }).select("orderNumber orderType createdAt orderStatus paymentStatus totalPaid totalAmount").lean();

  if (order) {
    invoice.orderNumber = order.orderNumber;
    invoice.orderCreatedAt = order.createdAt;
    invoice.orderStatus = order.orderStatus;
  }

  return invoice;
};

// VOID INVOICE
export const voidInvoice = async (restaurantId, invoiceId, data = {}) => {
  if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
    throw createError("Invalid invoice ID", 400);
  }

  const { voidedBy, voidReason } = data;

  validateObjectId(voidedBy, "voidedBy ID");

  const invoice = await Invoice.findOne({
    _id: invoiceId,
    restaurantId,
  });

  if (!invoice) {
    throw createError("Invoice not found", 404);
  }

  if (invoice.status === "VOIDED") {
    throw createError("Invoice is already voided", 409);
  }

  invoice.status = "VOIDED";
  invoice.voidReason = voidReason ? String(voidReason).trim() : null;
  invoice.voidedBy = voidedBy;
  invoice.voidedAt = new Date();

  await invoice.save();

  return invoice;
};

// GENERATE REFUND NUMBER (atomic counter: restaurant-slug-year-0001)
export const generateRefundNumber = async (restaurantId) => {
  validateObjectId(restaurantId, "restaurant ID");

  const restaurant = await Restaurant.findById(restaurantId).lean();
  if (!restaurant) {
    throw createError("Restaurant not found", 404);
  }

  const slug = String(restaurant.slug || "").trim();
  if (!slug) {
    throw createError("Restaurant slug is missing", 400);
  }

  const year = new Date().getFullYear();

  const sequence = await Sequence.findOneAndUpdate(
    { _id: restaurantId },
    { $inc: { refundCounter: 1 } },
    { upsert: true, returnDocument: "after" }
  );

  if (!sequence) {
    throw createError("Unable to generate refund number", 500);
  }

  const padded = String(sequence.refundCounter).padStart(4, "0");

  return `${slug}-${year}-${padded}`;
};

// CALCULATE REFUNDABLE AMOUNT FOR A PAYMENT
export const calculateRefundableAmount = async (restaurantId, paymentId) => {
  validateObjectId(paymentId, "payment ID");

  const payment = await Payment.findOne({
    _id: paymentId,
    restaurantId,
  }).lean();

  if (!payment) {
    throw createError("Payment not found", 404);
  }

  if (payment.totalRefunded === undefined || payment.totalRefunded === null) {
    payment.totalRefunded = 0;
  }
  if (payment.pendingRefundTotal === undefined || payment.pendingRefundTotal === null) {
    payment.pendingRefundTotal = 0;
  }

  const totalRefunded = payment.totalRefunded;
  const totalReserved = payment.pendingRefundTotal;

  return {
    payment,
    paymentAmount: payment.amount,
    totalRefunded,
    totalReserved,
    refundableAmount: Math.max(0, payment.amount - totalRefunded - totalReserved),
  };
};

// CALCULATE ORDER PAYMENT STATUS AFTER REFUND
const calculateOrderPaymentStatusAfterRefund = (totalPaid, totalRefunded) => {
  if (totalRefunded >= totalPaid && totalPaid > 0) return "REFUNDED";
  if (totalRefunded > 0) return "PARTIALLY_REFUNDED";
  if (totalPaid <= 0) return "UNPAID";
  return "PARTIALLY_PAID";
};

// CREATE REFUND
export const createRefund = async (restaurantId, data = {}) => {
  const {
    paymentId,
    orderId,
    amount,
    reason,
    notes,
    idempotencyKey,
    initiatedBy,
  } = data;

  validateObjectId(paymentId, "payment ID");
  validateObjectId(orderId, "order ID");
  validateObjectId(initiatedBy, "initiatedBy ID");

  if (!reason || !String(reason).trim()) {
    throw createError("Refund reason is required", 400);
  }

  if (!Number.isInteger(amount) || amount <= 0) {
    throw createError("Refund amount must be a positive integer in paise", 400);
  }

  // Fetch payment (restaurant-scoped)
  const payment = await Payment.findOne({
    _id: paymentId,
    restaurantId,
  }).lean();

  if (!payment) {
    throw createError("Payment not found", 404);
  }

  // Fetch order (restaurant-scoped)
  const order = await Order.findOne({
    _id: orderId,
    restaurantId,
  }).lean();

  if (!order) {
    throw createError("Order not found", 404);
  }

  // Verify payment belongs to order
  if (String(payment.orderId) !== String(order._id)) {
    throw createError("Payment does not belong to this order", 400);
  }

  // Check idempotency
  if (idempotencyKey) {
    const existing = await Refund.findOne({
      restaurantId,
      idempotencyKey,
    }).lean();
    if (existing) {
      return existing;
    }
  }

  // Atomically reserve the refund amount at the payment level with a guard
  // condition. The condition ensures payment.totalRefunded + payment.pendingRefundTotal
  // before increment leaves room for this refund amount. This prevents concurrent
  // refund creations from collectively exceeding the payment amount.
  const reservationResult = await Payment.updateOne(
    {
      _id: paymentId,
      restaurantId,
      $expr: {
        $lte: [
          { $add: [{ $ifNull: ["$totalRefunded", 0] }, { $ifNull: ["$pendingRefundTotal", 0] }] },
          { $subtract: [payment.amount, amount] },
        ],
      },
    },
    {
      $inc: { pendingRefundTotal: amount },
    }
  );

  if (reservationResult.modifiedCount === 0) {
    // Another concurrent refund consumed the remaining refundable balance.
    throw createError(
      `Refund amount (${amount}) exceeds remaining refundable amount`,
      400
    );
  }

  // Determine refund type: FULL if this equals the remaining refundable
  // amount before this refund was created.
  const refundableBeforeReservation = Math.max(
    0,
    payment.amount - (payment.totalRefunded || 0) - (payment.pendingRefundTotal || 0)
  );
  const refundType =
    amount >= refundableBeforeReservation && refundableBeforeReservation > 0
      ? "FULL"
      : "PARTIAL";

  // Generate refund number atomically
  const refundNumber = await generateRefundNumber(restaurantId);

  // Create refund record. If creation fails, release the pending reservation
  // to avoid leaking funds in pendingRefundTotal.
  let refund;
  try {
    refund = await Refund.create({
      restaurantId,
      paymentId,
      orderId,
      refundNumber,
      refundType,
      amount,
      currency: payment.currency || "INR",
      reason: String(reason).trim(),
      notes: notes ? String(notes).trim() : null,
      status: "PENDING",
      initiatedBy,
      idempotencyKey: idempotencyKey ? String(idempotencyKey).trim() : null,
    });
  } catch (error) {
    await Payment.updateOne(
      { _id: paymentId, restaurantId },
      { $inc: { pendingRefundTotal: -amount } }
    );
    throw error;
  }

  return refund;
};

// PROCESS REFUND
export const processRefund = async (restaurantId, refundId, data = {}) => {
  if (!mongoose.Types.ObjectId.isValid(refundId)) {
    throw createError("Invalid refund ID", 400);
  }

  const {
    status: newStatus,
    refundMethod,
    externalRefundReference,
    failureReason,
    processedBy,
  } = data;

  validateObjectId(processedBy, "processedBy ID");

  if (!REFUND_STATUS_VALUES.includes(newStatus)) {
    throw createError("Invalid refund status", 400);
  }

  if (newStatus !== "SUCCEEDED" && newStatus !== "FAILED") {
    throw createError("Refund can only be processed to SUCCEEDED or FAILED", 400);
  }

  const refund = await Refund.findOne({
    _id: refundId,
    restaurantId,
  });

  if (!refund) {
    throw createError("Refund not found", 404);
  }

  if (refund.status !== "PENDING") {
    throw createError(`Cannot process refund in ${refund.status} state`, 409);
  }

  // Fetch payment for amount validation (payment.amount is immutable)
  const payment = await Payment.findOne({
    _id: refund.paymentId,
    restaurantId,
  }).lean();

  if (!payment) {
    throw createError("Payment not found", 404);
  }

  if (payment.totalRefunded === undefined || payment.totalRefunded === null) {
    payment.totalRefunded = 0;
  }

  refund.status = newStatus;
  refund.processedBy = processedBy;
  refund.processedAt = new Date();

  if (newStatus === "SUCCEEDED") {
    refund.refundMethod = refundMethod ? String(refundMethod).trim() : null;
    refund.externalRefundReference = externalRefundReference
      ? String(externalRefundReference).trim()
      : null;

    // Persist the refund status transition BEFORE financial updates so the
    // refund is not left PENDING while funds have already moved. If any
    // financial update fails, compensate by reverting the refund to PENDING
    // and reversing only the financial changes that were actually applied.
    await refund.save();

    let paymentUpdated = false;
    let orderUpdated = false;

    try {
      // Atomically move the refund from pending reservation to succeeded
      // total. Decrement pendingRefundTotal and increment totalRefunded in a
      // single atomic update. The guard ensures totalRefunded + pendingRefundTotal
      // before increment does not exceed the payment amount. The refund amount
      // moves from pending to succeeded, so the total does not change.
      const paymentUpdateResult = await Payment.updateOne(
        {
          _id: refund.paymentId,
          restaurantId,
          $expr: {
            $lte: [
              { $add: [{ $ifNull: ["$totalRefunded", 0] }, { $ifNull: ["$pendingRefundTotal", 0] }] },
              payment.amount,
            ],
          },
        },
        {
          $inc: {
            pendingRefundTotal: -refund.amount,
            totalRefunded: refund.amount,
          },
        }
      );

      if (paymentUpdateResult.modifiedCount === 0) {
        throw createError(
          "Insufficient refundable balance due to concurrent refund processing",
          409
        );
      }
      paymentUpdated = true;

      // Atomically update order refunded totals with guard condition
      const order = await Order.findOne({
        _id: refund.orderId,
        restaurantId,
      }).lean();

      if (!order) {
        throw createError("Order not found", 404);
      }

      const newTotalRefunded = (order.totalRefunded || 0) + refund.amount;
      const newPaymentStatus = calculateOrderPaymentStatusAfterRefund(
        order.totalPaid || 0,
        newTotalRefunded
      );

      const updateResult = await Order.updateOne(
        {
          _id: refund.orderId,
          restaurantId,
          totalRefunded: order.totalRefunded || 0,
        },
        {
          $inc: { totalRefunded: refund.amount },
          $set: { paymentStatus: newPaymentStatus },
        }
      );

      if (updateResult.modifiedCount === 0) {
        throw createError(
          "Order refund totals were modified by another process",
          409
        );
      }
      orderUpdated = true;
    } catch (error) {
      // Compensate: revert the refund to PENDING and reverse only the
      // financial changes that were actually applied.
      try {
        if (paymentUpdated) {
          await Payment.updateOne(
            { _id: refund.paymentId, restaurantId },
            {
              $inc: {
                totalRefunded: -refund.amount,
                pendingRefundTotal: refund.amount,
              },
            }
          );
        }
        if (orderUpdated) {
          await Order.updateOne(
            { _id: refund.orderId, restaurantId },
            { $inc: { totalRefunded: -refund.amount } }
          );
        }
      } catch (compensateError) {
        // If compensation itself fails, log and rethrow the original error.
        // The refund remains SUCCEEDED with a detectable inconsistency.
        console.error(
          "CRITICAL: Refund compensation failed after processRefund error",
          { refundId: refund._id, error: compensateError.message }
        );
      }

      refund.status = "PENDING";
      refund.processedBy = null;
      refund.processedAt = null;
      refund.refundMethod = null;
      refund.externalRefundReference = null;
      refund.failureReason = error.message;
      await refund.save();

      throw error;
    }
  } else if (newStatus === "FAILED") {
    refund.failureReason = failureReason ? String(failureReason).trim() : null;

    // Release the pending reservation when a refund fails.
    await Payment.updateOne(
      { _id: refund.paymentId, restaurantId },
      { $inc: { pendingRefundTotal: -refund.amount } }
    );

    await refund.save();
  }

  return refund;
};

// CANCEL REFUND
export const cancelRefund = async (restaurantId, refundId, data = {}) => {
  if (!mongoose.Types.ObjectId.isValid(refundId)) {
    throw createError("Invalid refund ID", 400);
  }

  const { cancelledBy, cancelReason } = data;

  validateObjectId(cancelledBy, "cancelledBy ID");

  const refund = await Refund.findOne({
    _id: refundId,
    restaurantId,
  });

  if (!refund) {
    throw createError("Refund not found", 404);
  }

  if (refund.status !== "PENDING") {
    throw createError(`Cannot cancel refund in ${refund.status} state`, 409);
  }

  refund.status = "CANCELLED";
  refund.processedBy = cancelledBy;
  refund.processedAt = new Date();
  refund.failureReason = cancelReason ? String(cancelReason).trim() : null;

  // Release the pending reservation when a refund is cancelled.
  await Payment.updateOne(
    { _id: refund.paymentId, restaurantId },
    { $inc: { pendingRefundTotal: -refund.amount } }
  );

  await refund.save();

  return refund;
};

// LIST REFUNDS
export const listRefunds = async (restaurantId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20)
  );

  const filter = { restaurantId };

  if (query.status && REFUND_STATUS_VALUES.includes(query.status)) {
    filter.status = query.status;
  }

  if (query.refundType && ["FULL", "PARTIAL"].includes(query.refundType)) {
    filter.refundType = query.refundType;
  }

  if (query.paymentId && mongoose.Types.ObjectId.isValid(query.paymentId)) {
    filter.paymentId = query.paymentId;
  }

  if (query.orderId && mongoose.Types.ObjectId.isValid(query.orderId)) {
    filter.orderId = query.orderId;
  }

  if (query.refundNumber) {
    filter.refundNumber = String(query.refundNumber).trim();
  }

  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) {
      const fromDate = new Date(query.from);
      if (!isNaN(fromDate.getTime())) {
        filter.createdAt.$gte = fromDate;
      }
    }
    if (query.to) {
      const toDate = new Date(query.to);
      if (!isNaN(toDate.getTime())) {
        filter.createdAt.$lte = toDate;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  const skip = (page - 1) * limit;

  const [refunds, total] = await Promise.all([
    Refund.find(filter)
      .populate("initiatedBy", "name email role")
      .populate("processedBy", "name email role")
      .populate("paymentId", "amount method transactionRef status")
      .populate("orderId", "orderNumber orderType totalAmount paymentStatus")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Refund.countDocuments(filter),
  ]);

  return {
    refunds,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

// GET REFUND BY ID
export const getRefundById = async (restaurantId, refundId) => {
  if (!mongoose.Types.ObjectId.isValid(refundId)) {
    throw createError("Invalid refund ID", 400);
  }

  const refund = await Refund.findOne({
    _id: refundId,
    restaurantId,
  })
    .populate("initiatedBy", "name email role")
    .populate("processedBy", "name email role")
    .populate("paymentId", "amount method transactionRef status")
    .populate("orderId", "orderNumber orderType totalAmount paymentStatus totalPaid totalRefunded")
    .lean();

  if (!refund) {
    throw createError("Refund not found", 404);
  }

  return refund;
};

// GENERATE CORRECTION NUMBER (atomic counter: restaurant-slug-year-0001)
export const generateCorrectionNumber = async (restaurantId) => {
  validateObjectId(restaurantId, "restaurant ID");

  const restaurant = await Restaurant.findById(restaurantId).lean();
  if (!restaurant) {
    throw createError("Restaurant not found", 404);
  }

  const slug = String(restaurant.slug || "").trim();
  if (!slug) {
    throw createError("Restaurant slug is missing", 400);
  }

  const year = new Date().getFullYear();

  const sequence = await Sequence.findOneAndUpdate(
    { _id: restaurantId },
    { $inc: { correctionCounter: 1 } },
    { upsert: true, returnDocument: "after" }
  );

  if (!sequence) {
    throw createError("Unable to generate correction number", 500);
  }

  const padded = String(sequence.correctionCounter).padStart(4, "0");

  return `${slug}-${year}-${padded}`;
};

// CREATE PAYMENT CORRECTION
export const createPaymentCorrection = async (restaurantId, data = {}) => {
  const {
    paymentId,
    orderId,
    correctionType,
    fieldName,
    previousValue,
    correctedValue,
    reason,
    notes,
    correctedBy,
  } = data;

  validateObjectId(paymentId, "payment ID");
  validateObjectId(orderId, "order ID");
  validateObjectId(correctedBy, "correctedBy ID");

  if (!CORRECTION_TYPE_VALUES.includes(correctionType)) {
    throw createError(
      `Invalid correction type. Allowed: ${CORRECTION_TYPE_VALUES.join(", ")}`,
      400
    );
  }

  // Never allow amount correction
  if (fieldName === "amount") {
    throw createError("Payment amount cannot be corrected", 400);
  }

  const validFields = ["method", "transactionRef", "notes"];
  if (!validFields.includes(fieldName)) {
    throw createError(
      `Invalid correction field. Allowed: ${validFields.join(", ")}`,
      400
    );
  }

  // Fetch payment (restaurant-scoped)
  const payment = await Payment.findOne({
    _id: paymentId,
    restaurantId,
  });

  if (!payment) {
    throw createError("Payment not found", 404);
  }

  // Fetch order (restaurant-scoped)
  const order = await Order.findOne({
    _id: orderId,
    restaurantId,
  }).lean();

  if (!order) {
    throw createError("Order not found", 404);
  }

  // Verify payment belongs to order
  if (String(payment.orderId) !== String(order._id)) {
    throw createError("Payment does not belong to this order", 400);
  }

  // Capture previous value
  const prevValue = payment[fieldName] !== undefined ? String(payment[fieldName]) : "";

  // Generate correction number atomically
  const correctionNumber = await generateCorrectionNumber(restaurantId);

  // Create correction audit record
  const correction = await PaymentCorrection.create({
    restaurantId,
    paymentId,
    orderId,
    correctionNumber,
    correctionType,
    fieldName,
    previousValue: prevValue,
    correctedValue: String(correctedValue).trim(),
    reason: String(reason).trim(),
    notes: notes ? String(notes).trim() : null,
    correctedBy,
  });

  // Apply correction to payment (audit trail preserves history)
  const updateData = {};
  if (fieldName === "method") {
    updateData.method = correctedValue;
  } else if (fieldName === "transactionRef") {
    updateData.transactionRef = correctedValue ? String(correctedValue).trim() : null;
  } else if (fieldName === "notes") {
    updateData.notes = correctedValue ? String(correctedValue).trim() : null;
  }

  try {
    await Payment.updateOne({ _id: paymentId, restaurantId }, { $set: updateData });
  } catch (error) {
    // Remove the audit record if the payment update fails, so the correction
    // history cannot show a change that was never applied.
    await PaymentCorrection.deleteOne({ _id: correction._id, restaurantId });
    throw error;
  }

  return correction;
};

// LIST PAYMENT CORRECTIONS
export const listPaymentCorrections = async (restaurantId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20)
  );

  const filter = { restaurantId };

  if (query.paymentId && mongoose.Types.ObjectId.isValid(query.paymentId)) {
    filter.paymentId = query.paymentId;
  }

  if (query.orderId && mongoose.Types.ObjectId.isValid(query.orderId)) {
    filter.orderId = query.orderId;
  }

  if (query.correctionType && CORRECTION_TYPE_VALUES.includes(query.correctionType)) {
    filter.correctionType = query.correctionType;
  }

  if (query.fieldName) {
    filter.fieldName = String(query.fieldName).trim();
  }

  if (query.correctionNumber) {
    filter.correctionNumber = String(query.correctionNumber).trim();
  }

  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) {
      const fromDate = new Date(query.from);
      if (!isNaN(fromDate.getTime())) {
        filter.createdAt.$gte = fromDate;
      }
    }
    if (query.to) {
      const toDate = new Date(query.to);
      if (!isNaN(toDate.getTime())) {
        filter.createdAt.$lte = toDate;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  const skip = (page - 1) * limit;

  const [corrections, total] = await Promise.all([
    PaymentCorrection.find(filter)
      .populate("correctedBy", "name email role")
      .populate("paymentId", "amount method transactionRef status")
      .populate("orderId", "orderNumber orderType totalAmount")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PaymentCorrection.countDocuments(filter),
  ]);

  return {
    corrections,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};