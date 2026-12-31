import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/authorizeMiddleware.js";
import { PERMISSIONS } from "../constants/permissions.js";

import {
  recordPayment,
  listPayments,
  getPayment,
  getOrderPayments,
  getPaymentSummary,
  generateInvoiceNumber,
  createInvoice,
  listInvoices,
  getInvoice,
  getInvoiceForPrint,
  voidInvoice,
  generateRefundNumber,
  createRefund,
  listRefunds,
  getRefund,
  processRefund,
  cancelRefund,
  getRefundableAmount,
  createPaymentCorrection,
  listPaymentCorrections,
} from "../controllers/billingController.js";
import {
  getOverview,
  getPayments,
  getRefunds,
  getOutstanding,
  getTrends,
  getTransactions,
} from "../controllers/billingAnalyticsController.js";

const router = express.Router();

// All billing routes require authentication.
router.use(protect);

// Record a payment
router.post(
  "/payments",
  authorize(PERMISSIONS.BILLING_MANAGE),
  recordPayment
);

// List payments
router.get(
  "/payments",
  authorize(PERMISSIONS.BILLING_VIEW),
  listPayments
);

// Get single payment
router.get(
  "/payments/:id",
  authorize(PERMISSIONS.BILLING_VIEW),
  getPayment
);

// Get payments for an order
router.get(
  "/orders/:orderId/payments",
  authorize(PERMISSIONS.BILLING_VIEW),
  getOrderPayments
);

// Get payment summary for an order
router.get(
  "/orders/:orderId/summary",
  authorize(PERMISSIONS.BILLING_VIEW),
  getPaymentSummary
);

// Generate next invoice number
router.get(
  "/invoices/number",
  authorize(PERMISSIONS.BILLING_MANAGE),
  generateInvoiceNumber
);

// Create an invoice
router.post(
  "/invoices",
  authorize(PERMISSIONS.BILLING_MANAGE),
  createInvoice
);

// List invoices
router.get(
  "/invoices",
  authorize(PERMISSIONS.BILLING_VIEW),
  listInvoices
);

// Get single invoice
router.get(
  "/invoices/:id",
  authorize(PERMISSIONS.BILLING_VIEW),
  getInvoice
);

// Get invoice for print/receipt
router.get(
  "/invoices/:id/print",
  authorize(PERMISSIONS.BILLING_VIEW),
  getInvoiceForPrint
);

// Void an invoice
router.patch(
  "/invoices/:id/void",
  authorize(PERMISSIONS.BILLING_MANAGE),
  voidInvoice
);

// Generate next refund number
router.get(
  "/refunds/number",
  authorize(PERMISSIONS.REFUNDS_MANAGE),
  generateRefundNumber
);

// Create a refund
router.post(
  "/refunds",
  authorize(PERMISSIONS.REFUNDS_MANAGE),
  createRefund
);

// List refunds
router.get(
  "/refunds",
  authorize(PERMISSIONS.REFUNDS_VIEW),
  listRefunds
);

// Get refundable amount for a payment
router.get(
  "/refunds/refundable/:paymentId",
  authorize(PERMISSIONS.REFUNDS_VIEW),
  getRefundableAmount
);

// Get single refund
router.get(
  "/refunds/:id",
  authorize(PERMISSIONS.REFUNDS_VIEW),
  getRefund
);

// Process a refund
router.patch(
  "/refunds/:id/process",
  authorize(PERMISSIONS.REFUNDS_MANAGE),
  processRefund
);

// Cancel a refund
router.patch(
  "/refunds/:id/cancel",
  authorize(PERMISSIONS.REFUNDS_MANAGE),
  cancelRefund
);

// Create a payment correction
router.post(
  "/payments/:id/corrections",
  authorize(PERMISSIONS.PAYMENTS_CORRECT),
  createPaymentCorrection
);

// List payment corrections for a payment
router.get(
  "/payments/:id/corrections",
  authorize(PERMISSIONS.PAYMENTS_CORRECT),
  listPaymentCorrections
);

// Analytics: Overview
router.get(
  "/analytics/overview",
  authorize(PERMISSIONS.BILLING_VIEW),
  getOverview
);

// Analytics: Payment distribution
router.get(
  "/analytics/payments",
  authorize(PERMISSIONS.BILLING_VIEW),
  getPayments
);

// Analytics: Refund summary
router.get(
  "/analytics/refunds",
  authorize(PERMISSIONS.BILLING_VIEW),
  getRefunds
);

// Analytics: Outstanding payments
router.get(
  "/analytics/outstanding",
  authorize(PERMISSIONS.BILLING_VIEW),
  getOutstanding
);

// Analytics: Financial trends
router.get(
  "/analytics/trends",
  authorize(PERMISSIONS.BILLING_VIEW),
  getTrends
);

// Analytics: Recent transactions
router.get(
  "/analytics/transactions",
  authorize(PERMISSIONS.BILLING_VIEW),
  getTransactions
);

export default router;