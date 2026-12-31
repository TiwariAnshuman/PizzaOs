import mongoose from "mongoose";

import {
  Order,
  Payment,
  Refund,
  Invoice,
  Restaurant,
  FinancialReconciliation,
  ReconciliationDiscrepancy,
  ReconciliationDetection,
} from "../models/index.js";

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

const getTimezoneOffset = (tz, date) => {
  const utcStr = date.toLocaleString("en-US", { timeZone: "UTC" });
  const tzStr = date.toLocaleString("en-US", { timeZone: tz });
  const utcDate = new Date(utcStr);
  const tzDate = new Date(tzStr);
  return tzDate.getTime() - utcDate.getTime();
};

const dateInTimezone = (year, month, day, hour, minute, second, tz) => {
  const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
  const utcDate = new Date(dateStr + "Z");
  const offset = getTimezoneOffset(tz, utcDate);
  return new Date(utcDate.getTime() - offset);
};

const getRestaurantTimezone = async (restaurantId) => {
  const restaurant = await Restaurant.findById(restaurantId).lean();
  return restaurant?.settings?.timezone || "Asia/Kolkata";
};

const getPeriodRange = (startDate, endDate, timezone) => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const startStr = formatter.format(startDate);
  const endStr = formatter.format(endDate);
  const [sy, sm, sd] = startStr.split("-").map(Number);
  const [ey, em, ed] = endStr.split("-").map(Number);
  const startUtc = dateInTimezone(sy, sm, sd, 0, 0, 0, timezone);
  const endUtc = dateInTimezone(ey, em, ed, 23, 59, 59, timezone);
  endUtc.setMilliseconds(999);
  return { startDate: startUtc, endDate: endUtc };
};

const derivePaymentStatus = (totalPaid, totalAmount, totalRefunded) => {
  if (totalRefunded >= totalPaid && totalPaid > 0) return "REFUNDED";
  if (totalRefunded > 0 && totalRefunded < totalPaid && totalPaid > 0) return "PARTIALLY_REFUNDED";
  if (totalPaid <= 0 && totalRefunded === 0) return "UNPAID";
  if (totalPaid >= totalAmount && totalRefunded === 0) return "PAID";
  if (totalPaid > 0 && totalPaid < totalAmount && totalRefunded === 0) return "PARTIALLY_PAID";
  return null;
};

const normalizeRef = (ref) => {
  if (ref == null) return null;
  const s = String(ref).trim();
  return s.length > 0 ? s.toLowerCase() : null;
};

const validateMixed = (payload) => {
  if (payload == null) return {};
  if (typeof payload !== "object" || Array.isArray(payload)) return {};
  return payload;
};

const upsertDiscrepancy = async (
  restaurantId,
  discrepancyType,
  severity,
  description,
  context,
  relatedIds = {}
) => {
  const issueKey = ReconciliationDiscrepancy.generateIssueKey(discrepancyType, restaurantId, context);

  const discrepancy = await ReconciliationDiscrepancy.findOneAndUpdate(
    { restaurantId, issueKey },
    {
      $setOnInsert: {
        restaurantId,
        issueKey,
        discrepancyType,
        severity,
        status: "OPEN",
        description,
        context: validateMixed(context),
        firstDetectedAt: new Date(),
        ...relatedIds,
      },
      $set: {
        lastDetectedAt: new Date(),
      },
      $inc: { runCount: 1 },
    },
    { upsert: true, returnDocument: "after" }
  );

  return discrepancy;
};

const createDetection = async (
  restaurantId,
  runId,
  discrepancyId,
  discrepancyType,
  amountsInvolved = {}
) => {
  try {
    const detection = await ReconciliationDetection.create({
      restaurantId,
      reconciliationRunId: runId,
      discrepancyId,
      discrepancyType,
      detectedAt: new Date(),
      amountsInvolved: validateMixed(amountsInvolved),
    });
    return detection;
  } catch (error) {
    if (error.code === 11000) {
      return null;
    }
    throw error;
  }
};

const detectPaymentDiscrepancies = async (restaurantId, runId) => {
  const orders = await Order.find({ restaurantId })
    .select("totalAmount totalPaid orderNumber")
    .lean();

  const paymentSums = await Payment.aggregate([
    { $match: { restaurantId, status: "COMPLETED" } },
    { $group: { _id: "$orderId", sum: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);

  const paymentMap = {};
  for (const p of paymentSums) {
    paymentMap[String(p._id)] = p;
  }

  const issues = [];
  for (const order of orders) {
    const orderIdStr = String(order._id);
    const info = paymentMap[orderIdStr];
    const completedSum = info ? info.sum : 0;
    const totalPaid = order.totalPaid || 0;

    let discrepancyType;
    let amountsInvolved;

    if (completedSum === 0 && totalPaid > 0) {
      discrepancyType = "MISSING_PAYMENT_RECORDS";
      amountsInvolved = { orderTotalPaid: totalPaid, completedSum: 0 };
    } else if (completedSum > 0 && totalPaid > completedSum) {
      discrepancyType = "PAYMENT_UNDER_RECORDED";
      amountsInvolved = { orderTotalPaid: totalPaid, completedSum };
    } else if (totalPaid < completedSum) {
      discrepancyType = "PAYMENT_OVER_RECORDED";
      amountsInvolved = { orderTotalPaid: totalPaid, completedSum };
    } else {
      continue;
    }

    const discrepancy = await upsertDiscrepancy(
      restaurantId,
      discrepancyType,
      "high",
      `${discrepancyType} for order`,
      { orderId: order._id, orderTotalPaid: totalPaid, completedSum },
      { relatedOrderId: order._id }
    );

    await createDetection(
      restaurantId,
      runId,
      discrepancy._id,
      discrepancyType,
      amountsInvolved
    );

    issues.push({ type: discrepancyType });
  }

  return issues;
};

const detectPaymentStatusMismatches = async (restaurantId, runId) => {
  const orders = await Order.find({ restaurantId })
    .select("totalAmount totalPaid totalRefunded paymentStatus orderNumber")
    .lean();

  const issues = [];
  for (const order of orders) {
    const expected = derivePaymentStatus(
      order.totalPaid || 0,
      order.totalAmount || 0,
      order.totalRefunded || 0
    );

    if (expected === null) continue;

    if (order.paymentStatus !== expected) {
      const discrepancy = await upsertDiscrepancy(
        restaurantId,
        "PAYMENT_STATUS_MISMATCH",
        "medium",
        `Payment status mismatch`,
        { orderId: order._id, storedStatus: order.paymentStatus, expectedStatus: expected },
        { relatedOrderId: order._id }
      );

      await createDetection(
        restaurantId,
        runId,
        discrepancy._id,
        "PAYMENT_STATUS_MISMATCH",
        { storedStatus: order.paymentStatus, expectedStatus: expected }
      );

      issues.push({ type: "PAYMENT_STATUS_MISMATCH" });
    }
  }

  return issues;
};

const detectRefundDiscrepancies = async (restaurantId, runId) => {
  const paymentRefundSums = await Refund.aggregate([
    { $match: { restaurantId, status: "SUCCEEDED" } },
    { $group: { _id: "$paymentId", sum: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);

  const paymentRefundMap = {};
  for (const r of paymentRefundSums) {
    paymentRefundMap[String(r._id)] = r;
  }

  const payments = await Payment.find({ restaurantId })
    .select("amount totalRefunded orderId")
    .lean();

  const issues = [];

  for (const payment of payments) {
    const info = paymentRefundMap[String(payment._id)];
    const refundSum = info ? info.sum : 0;
    const storedTotalRefunded = payment.totalRefunded || 0;

    if (refundSum !== storedTotalRefunded) {
      const discrepancy = await upsertDiscrepancy(
        restaurantId,
        "REFUND_PAYMENT_MISMATCH",
        "high",
        `Refund payment-level mismatch`,
        { paymentId: payment._id, refundSum, storedTotalRefunded },
        { relatedPaymentId: payment._id }
      );

      await createDetection(
        restaurantId,
        runId,
        discrepancy._id,
        "REFUND_PAYMENT_MISMATCH",
        { refundSum, storedTotalRefunded }
      );

      issues.push({ type: "REFUND_PAYMENT_MISMATCH" });
    }

    if (refundSum > payment.amount) {
      const discrepancy = await upsertDiscrepancy(
        restaurantId,
        "OVER_REFUND",
        "high",
        `Refund exceeds payment amount`,
        { paymentId: payment._id, refundSum, paymentAmount: payment.amount },
        { relatedPaymentId: payment._id, relatedOrderId: payment.orderId }
      );

      await createDetection(
        restaurantId,
        runId,
        discrepancy._id,
        "OVER_REFUND",
        { refundSum, paymentAmount: payment.amount }
      );

      issues.push({ type: "OVER_REFUND" });
    }
  }

  const orderRefundSums = await Refund.aggregate([
    { $match: { restaurantId, status: "SUCCEEDED" } },
    { $group: { _id: "$orderId", sum: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);

  const orderRefundMap = {};
  for (const r of orderRefundSums) {
    orderRefundMap[String(r._id)] = r;
  }

  const orders = await Order.find({ restaurantId })
    .select("totalRefunded orderNumber")
    .lean();

  for (const order of orders) {
    const info = orderRefundMap[String(order._id)];
    const refundSum = info ? info.sum : 0;
    const storedTotalRefunded = order.totalRefunded || 0;

    if (refundSum !== storedTotalRefunded) {
      const discrepancy = await upsertDiscrepancy(
        restaurantId,
        "REFUND_ORDER_MISMATCH",
        "high",
        `Refund order-level mismatch`,
        { orderId: order._id, refundSum, storedTotalRefunded },
        { relatedOrderId: order._id }
      );

      await createDetection(
        restaurantId,
        runId,
        discrepancy._id,
        "REFUND_ORDER_MISMATCH",
        { refundSum, storedTotalRefunded }
      );

      issues.push({ type: "REFUND_ORDER_MISMATCH" });
    }
  }

  return issues;
};

const detectDuplicatePayments = async (restaurantId, runId) => {
  const byTxnRef = await Payment.aggregate([
    { $match: { restaurantId, status: "COMPLETED", transactionRef: { $ne: null } } },
    { $addFields: { normRef: { $toLower: { $trim: { input: "$transactionRef" } } } } },
    { $match: { normRef: { $ne: "" } } },
    { $group: { _id: { orderId: "$orderId", normRef: "$normRef" }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]);

  const issues = [];

  for (const group of byTxnRef) {
    const discrepancy = await upsertDiscrepancy(
      restaurantId,
      "DUPLICATE_PAYMENT",
      "high",
      `Duplicate payments with same transaction reference`,
      { orderId: group._id.orderId, transactionRef: group._id.normRef },
      { relatedOrderId: group._id.orderId }
    );

    await createDetection(
      restaurantId,
      runId,
      discrepancy._id,
      "DUPLICATE_PAYMENT",
      { paymentCount: group.count }
    );

    issues.push({ type: "DUPLICATE_PAYMENT" });
  }

  const byIdempotency = await Payment.aggregate([
    { $match: { restaurantId, idempotencyKey: { $ne: null } } },
    { $group: { _id: { orderId: "$orderId", key: "$idempotencyKey" }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]);

  for (const group of byIdempotency) {
    const discrepancy = await upsertDiscrepancy(
      restaurantId,
      "DUPLICATE_PAYMENT",
      "high",
      `Duplicate payments with same idempotency key`,
      { orderId: group._id.orderId, idempotencyKey: group._id.key },
      { relatedOrderId: group._id.orderId }
    );

    await createDetection(
      restaurantId,
      runId,
      discrepancy._id,
      "DUPLICATE_PAYMENT",
      { paymentCount: group.count }
    );

    issues.push({ type: "DUPLICATE_PAYMENT" });
  }

  return issues;
};

const detectInvoiceDiscrepancies = async (restaurantId, runId) => {
  const invoices = await Invoice.find({ restaurantId })
    .select("orderId paymentStatusSnapshot totalPaidSnapshot totalAmount invoiceNumber")
    .lean();

  const issues = [];

  for (const invoice of invoices) {
    const order = await Order.findOne({ _id: invoice.orderId, restaurantId }).lean();

    if (!order) {
      const discrepancy = await upsertDiscrepancy(
        restaurantId,
        "INVOICE_ARITHMETIC_MISMATCH",
        "high",
        `Invoice references non-existent order`,
        { invoiceId: invoice._id, orderId: invoice.orderId },
        { relatedInvoiceId: invoice._id }
      );

      await createDetection(
        restaurantId,
        runId,
        discrepancy._id,
        "INVOICE_ARITHMETIC_MISMATCH",
        { orderId: invoice.orderId }
      );

      issues.push({ type: "INVOICE_ARITHMETIC_MISMATCH" });
      continue;
    }

    const expectedStatus = derivePaymentStatus(
      invoice.totalPaidSnapshot || 0,
      invoice.totalAmount || 0,
      0
    );

    if (expectedStatus !== null && invoice.paymentStatusSnapshot !== expectedStatus) {
      const discrepancy = await upsertDiscrepancy(
        restaurantId,
        "INVOICE_SNAPSHOT_STATUS_INCONSISTENT",
        "medium",
        `Invoice payment status snapshot inconsistent`,
        { invoiceId: invoice._id, storedStatus: invoice.paymentStatusSnapshot, expectedStatus },
        { relatedInvoiceId: invoice._id }
      );

      await createDetection(
        restaurantId,
        runId,
        discrepancy._id,
        "INVOICE_SNAPSHOT_STATUS_INCONSISTENT",
        { storedStatus: invoice.paymentStatusSnapshot, expectedStatus }
      );

      issues.push({ type: "INVOICE_SNAPSHOT_STATUS_INCONSISTENT" });
    }
  }

  return issues;
};

const calculatePeriodTotals = async (restaurantId, startDate, endDate) => {
  const grossResult = await Payment.aggregate([
    { $match: { restaurantId, status: "COMPLETED", createdAt: { $gte: startDate, $lte: endDate } } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  const grossCollections = grossResult[0]?.total || 0;

  const refundResult = await Refund.aggregate([
    { $match: { restaurantId, status: "SUCCEEDED", processedAt: { $gte: startDate, $lte: endDate } } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  const successfulRefunds = refundResult[0]?.total || 0;

  const netPosition = grossCollections - successfulRefunds;

  const outstandingResult = await Order.aggregate([
    { $match: { restaurantId, orderStatus: { $ne: "CANCELLED" } } },
    { $project: { outstanding: { $max: [{ $subtract: ["$totalAmount", "$totalPaid"] }, 0] } } },
    { $group: { _id: null, total: { $sum: "$outstanding" } } },
  ]);
  const totalOutstanding = outstandingResult[0]?.total || 0;

  return { grossCollections, successfulRefunds, netPosition, totalOutstanding };
};

export const runReconciliation = async (restaurantId, period, createdBy) => {
  validateObjectId(restaurantId, "restaurant ID");
  validateObjectId(createdBy, "createdBy ID");

  const run = await FinancialReconciliation.create({
    restaurantId,
    period: {
      startDate: period.startDate,
      endDate: period.endDate,
      timezone: period.timezone || "Asia/Kolkata",
    },
    status: "RUNNING",
    createdBy,
  });

  try {
    const tz = period.timezone || "Asia/Kolkata";
    const range = getPeriodRange(period.startDate, period.endDate, tz);

    const paymentIssues = await detectPaymentDiscrepancies(restaurantId, run._id);
    const statusIssues = await detectPaymentStatusMismatches(restaurantId, run._id);
    const refundIssues = await detectRefundDiscrepancies(restaurantId, run._id);
    const duplicateIssues = await detectDuplicatePayments(restaurantId, run._id);
    const invoiceIssues = await detectInvoiceDiscrepancies(restaurantId, run._id);

    const allIssues = [
      ...paymentIssues,
      ...statusIssues,
      ...refundIssues,
      ...duplicateIssues,
      ...invoiceIssues,
    ];

    const summary = new Map();
    for (const issue of allIssues) {
      const key = issue.type;
      summary.set(key, (summary.get(key) || 0) + 1);
    }

    const totals = await calculatePeriodTotals(restaurantId, range.startDate, range.endDate);

    run.status = "COMPLETED";
    run.completedAt = new Date();
    run.summary = summary;
    run.totals = totals;
    await run.save();

    return { run, summary, totals: run.totals, issueCount: allIssues.length };
  } catch (error) {
    run.status = "FAILED";
    run.failureReason = error.message;
    run.completedAt = new Date();
    await run.save();
    throw error;
  }
};
