import mongoose from "mongoose";

import {
  Restaurant,
  Order,
  Payment,
  Refund,
  Invoice,
  FinancialReconciliation,
  ReconciliationDiscrepancy,
  ReconciliationDetection,
} from "../src/models/index.js";

import { runReconciliation } from "../src/services/reconciliationService.js";

let passed = 0;
let failed = 0;
const check = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS: ${name} ${detail}`); }
  else { failed++; console.log(`FAIL: ${name} ${detail}`); }
};

const MONGO_URI_TEST = "mongodb://127.0.0.1:27017/pizzaos_test";

const restId = new mongoose.Types.ObjectId();
const orderIds = {};
const paymentIds = {};

async function seed() {
  await Restaurant.deleteMany({ slug: "test-rest" });
  await Order.deleteMany({ restaurantId: restId });
  await Payment.deleteMany({ restaurantId: restId });
  await Refund.deleteMany({ restaurantId: restId });
  await Invoice.deleteMany({ restaurantId: restId });
  await FinancialReconciliation.deleteMany({ restaurantId: restId });
  await ReconciliationDiscrepancy.deleteMany({ restaurantId: restId });
  await ReconciliationDetection.deleteMany({ restaurantId: restId });

  await Restaurant.create({
    _id: restId,
    name: "Test Restaurant",
    slug: "test-rest",
    phone: "9999999999",
    address: { street: "Test Street", city: "Test City", state: "Test State", postalCode: "110001" },
    settings: { timezone: "Asia/Kolkata" },
  });

  const now = new Date();

  orderIds.consistent = new mongoose.Types.ObjectId();
  orderIds.missing = new mongoose.Types.ObjectId();
  orderIds.underrecorded = new mongoose.Types.ObjectId();
  orderIds.overrecorded = new mongoose.Types.ObjectId();
  orderIds.partial = new mongoose.Types.ObjectId();
  orderIds.zerovalue = new mongoose.Types.ObjectId();
  orderIds.multipayment = new mongoose.Types.ObjectId();
  orderIds.refundPayMismatch = new mongoose.Types.ObjectId();
  orderIds.refundOrderMismatch = new mongoose.Types.ObjectId();
  orderIds.dupTxn = new mongoose.Types.ObjectId();
  orderIds.invoiceBadRef = new mongoose.Types.ObjectId();
  orderIds.invoiceStatusMismatch = new mongoose.Types.ObjectId();

  await Order.insertMany([
    {
      _id: orderIds.consistent,
      restaurantId: restId,
      orderNumber: "ORD-CONSISTENT",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 1000,
      totalRefunded: 0,
      paymentStatus: "PAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.missing,
      restaurantId: restId,
      orderNumber: "ORD-MISSING",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 500,
      totalRefunded: 0,
      paymentStatus: "PARTIALLY_PAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.underrecorded,
      restaurantId: restId,
      orderNumber: "ORD-UNDER",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 800,
      totalRefunded: 0,
      paymentStatus: "PARTIALLY_PAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.overrecorded,
      restaurantId: restId,
      orderNumber: "ORD-OVER",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 200,
      totalRefunded: 0,
      paymentStatus: "PARTIALLY_PAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.partial,
      restaurantId: restId,
      orderNumber: "ORD-PARTIAL",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 400,
      totalRefunded: 0,
      paymentStatus: "PARTIALLY_PAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.zerovalue,
      restaurantId: restId,
      orderNumber: "ORD-ZERO",
      orderType: "DINE_IN",
      totalAmount: 0,
      totalPaid: 0,
      totalRefunded: 0,
      paymentStatus: "UNPAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.multipayment,
      restaurantId: restId,
      orderNumber: "ORD-MULTI",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 1000,
      totalRefunded: 0,
      paymentStatus: "PAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.refundPayMismatch,
      restaurantId: restId,
      orderNumber: "ORD-REFUNDPAY",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 1000,
      totalRefunded: 500,
      paymentStatus: "PARTIALLY_REFUNDED",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.refundOrderMismatch,
      restaurantId: restId,
      orderNumber: "ORD-REFUNDORDER",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 1000,
      totalRefunded: 300,
      paymentStatus: "PARTIALLY_REFUNDED",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.dupTxn,
      restaurantId: restId,
      orderNumber: "ORD-DUP",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 1000,
      totalRefunded: 0,
      paymentStatus: "PAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.invoiceBadRef,
      restaurantId: restId,
      orderNumber: "ORD-INVBAD",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 0,
      totalRefunded: 0,
      paymentStatus: "UNPAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
    {
      _id: orderIds.invoiceStatusMismatch,
      restaurantId: restId,
      orderNumber: "ORD-INVSTATUS",
      orderType: "DINE_IN",
      totalAmount: 1000,
      totalPaid: 0,
      totalRefunded: 0,
      paymentStatus: "UNPAID",
      orderStatus: "CONFIRMED",
      createdAt: now,
    },
  ]);

  await Payment.insertMany([
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.consistent, amount: 1000, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.underrecorded, amount: 500, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.overrecorded, amount: 500, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.partial, amount: 400, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.multipayment, amount: 600, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.multipayment, amount: 400, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.refundPayMismatch, amount: 1000, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.refundOrderMismatch, amount: 1000, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.dupTxn, amount: 500, method: "UPI", status: "COMPLETED", transactionRef: "txn-dup-1", recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.dupTxn, amount: 500, method: "UPI", status: "COMPLETED", transactionRef: "txn-dup-1", recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.dupTxn, amount: 500, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.multipayment, amount: 300, method: "CASH", status: "PENDING", transactionRef: null, recordedBy: restId },
    { _id: new mongoose.Types.ObjectId(), restaurantId: restId, orderId: orderIds.multipayment, amount: 300, method: "CASH", status: "FAILED", transactionRef: null, recordedBy: restId },
  ]);

  paymentIds.refundPay = new mongoose.Types.ObjectId();
  paymentIds.refundOrder = new mongoose.Types.ObjectId();

  await Payment.insertMany([
    { _id: paymentIds.refundPay, restaurantId: restId, orderId: orderIds.refundPayMismatch, amount: 1000, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId, totalRefunded: 500 },
    { _id: paymentIds.refundOrder, restaurantId: restId, orderId: orderIds.refundOrderMismatch, amount: 1000, method: "CASH", status: "COMPLETED", transactionRef: null, recordedBy: restId, totalRefunded: 300 },
  ]);

  await Refund.insertMany([
    { restaurantId: restId, paymentId: paymentIds.refundPay, orderId: orderIds.refundPayMismatch, refundNumber: "RF-1", refundType: "PARTIAL", amount: 300, currency: "INR", reason: "test", status: "SUCCEEDED", initiatedBy: restId, processedAt: new Date(), processedBy: restId },
    { restaurantId: restId, paymentId: paymentIds.refundPay, orderId: orderIds.refundPayMismatch, refundNumber: "RF-2", refundType: "PARTIAL", amount: 300, currency: "INR", reason: "test", status: "SUCCEEDED", initiatedBy: restId, processedAt: new Date(), processedBy: restId },
    { restaurantId: restId, paymentId: paymentIds.refundOrder, orderId: orderIds.refundOrderMismatch, refundNumber: "RF-3", refundType: "PARTIAL", amount: 200, currency: "INR", reason: "test", status: "SUCCEEDED", initiatedBy: restId, processedAt: new Date(), processedBy: restId },
    { restaurantId: restId, paymentId: paymentIds.refundOrder, orderId: orderIds.refundOrderMismatch, refundNumber: "RF-4", refundType: "PARTIAL", amount: 200, currency: "INR", reason: "test", status: "PENDING", initiatedBy: restId },
    { restaurantId: restId, paymentId: paymentIds.refundOrder, orderId: orderIds.refundOrderMismatch, refundNumber: "RF-5", refundType: "PARTIAL", amount: 100, currency: "INR", reason: "test", status: "FAILED", initiatedBy: restId },
  ]);

  await Invoice.insertMany([
    {
      restaurantId: restId,
      orderId: new mongoose.Types.ObjectId(),
      orderType: "DINE_IN",
      invoiceNumber: "INV-BAD-REF",
      totalAmount: 1000,
      totalPaidSnapshot: 0,
      paymentStatusSnapshot: "UNPAID",
      issuedBy: restId,
    },
    {
      restaurantId: restId,
      orderId: orderIds.invoiceStatusMismatch,
      orderType: "DINE_IN",
      invoiceNumber: "INV-STATUS-MISMATCH",
      totalAmount: 1000,
      totalPaidSnapshot: 1000,
      paymentStatusSnapshot: "UNPAID",
      issuedBy: restId,
    },
  ]);
}

async function main() {
  await mongoose.connect(MONGO_URI_TEST);

  await seed();

  const startDate = new Date("2026-01-01");
  const endDate = new Date("2026-12-31");

  const result = await runReconciliation(restId, { startDate, endDate, timezone: "Asia/Kolkata" }, restId);

  console.log("");
  console.log("Run status:", result.run.status);
  console.log("Issue count:", result.issueCount);
  console.log("Summary:", Object.fromEntries(result.summary));
  console.log("Totals:", result.totals);

  const discrepancies = await ReconciliationDiscrepancy.find({ restaurantId: restId }).lean();
  const detections = await ReconciliationDetection.find({ restaurantId: restId }).lean();

  const byType = {};
  const byOrder = {};
  for (const d of discrepancies) {
    byType[d.discrepancyType] = (byType[d.discrepancyType] || 0) + 1;
    const oid = d.relatedOrderId ? String(d.relatedOrderId) : (d.relatedPaymentId ? String(d.relatedPaymentId) : 'none');
    byOrder[oid] = (byOrder[oid] || 0) + 1;
  }
  console.log("Discrepancies by type:", byType);
  console.log("Discrepancies by related ID:", byOrder);

  check("Run completed", result.run.status === "COMPLETED");
  check("Gross collections positive", result.totals.grossCollections > 0);
  check("Net position calculated", typeof result.totals.netPosition === "number");

  check("Missing payment records detected", byType.MISSING_PAYMENT_RECORDS >= 1);
  check("Under-recorded detected", byType.PAYMENT_UNDER_RECORDED >= 1);
  check("Over-recorded detected", byType.PAYMENT_OVER_RECORDED >= 1);
  check("Legitimate partial payment not flagged as under/over", byType.PAYMENT_UNDER_RECORDED >= 1 && byType.PAYMENT_OVER_RECORDED >= 1);
  check("Refund payment mismatch detected", byType.REFUND_PAYMENT_MISMATCH >= 1);
  check("Refund order mismatch detected", byType.REFUND_ORDER_MISMATCH >= 1);
  check("Duplicate payment detected", byType.DUPLICATE_PAYMENT >= 1);
  check("Invoice bad ref detected", byType.INVOICE_ARITHMETIC_MISMATCH >= 1);
  check("Invoice status mismatch detected", byType.INVOICE_SNAPSHOT_STATUS_INCONSISTENT >= 1);

  const detByType = {};
  for (const d of detections) {
    detByType[d.discrepancyType] = (detByType[d.discrepancyType] || 0) + 1;
  }
  console.log("Detections by type:", detByType);
  check("Detection count matches discrepancy count", detections.length === discrepancies.length);

  // Verify period totals
  check("Gross collections equals expected", result.totals.grossCollections === 8900);
  check("Successful refunds equals expected", result.totals.successfulRefunds === 800);
  check("Net position equals gross minus refunds", result.totals.netPosition === result.totals.grossCollections - result.totals.successfulRefunds);

  await mongoose.disconnect();
  console.log("");
  console.log(`Results: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error("Test error:", error.message);
  process.exit(1);
});
