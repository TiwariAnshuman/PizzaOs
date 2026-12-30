import api from "./api";

// Get a single payment by ID.
// Response: { success, message, payment }
const getPayment = async (id) => {
  const response = await api.get(`/billing/payments/${id}`);
  return response.data.payment;
};

// Generate the next invoice number for the restaurant.
// Response: { success, message, invoiceNumber }
const generateInvoiceNumber = async () => {
  const response = await api.get("/billing/invoices/number");
  return response.data;
};

// Create an invoice for an order. Body: { orderId }.
// Response: { success, message, invoice }
const createInvoice = async (payload) => {
  const response = await api.post("/billing/invoices", payload);
  return response.data.invoice;
};

// List invoices with optional filters/pagination.
// Response: { success, message, invoices, pagination }
const listInvoices = async (params = {}) => {
  const response = await api.get("/billing/invoices", { params });
  return response.data;
};

// Get a single invoice by ID.
// Response: { success, message, invoice }
const getInvoice = async (id) => {
  const response = await api.get(`/billing/invoices/${id}`);
  return response.data.invoice;
};

// Get an invoice formatted for print/receipt.
// Response: { success, message, invoice }
const getInvoiceForPrint = async (id) => {
  const response = await api.get(`/billing/invoices/${id}/print`);
  return response.data.invoice;
};

// Void an invoice. Body: { voidReason? }.
// Response: { success, message, invoice }
const voidInvoice = async (id, payload = {}) => {
  const response = await api.patch(`/billing/invoices/${id}/void`, payload);
  return response.data.invoice;
};

// Generate the next refund number for the restaurant.
// Response: { success, message, refundNumber }
const generateRefundNumber = async () => {
  const response = await api.get("/billing/refunds/number");
  return response.data;
};

// Create a refund. Body: { paymentId, orderId, amount, reason, notes?, idempotencyKey? }.
// Response: { success, message, refund }
const createRefund = async (payload) => {
  const response = await api.post("/billing/refunds", payload);
  return response.data.refund;
};

// List refunds with optional filters/pagination.
// Response: { success, message, refunds, pagination }
const listRefunds = async (params = {}) => {
  const response = await api.get("/billing/refunds", { params });
  return response.data;
};

// Get the refundable amount for a payment.
// Response: { success, message, payment, paymentAmount, totalRefunded, refundableAmount }
const getRefundableAmount = async (paymentId) => {
  const response = await api.get(`/billing/refunds/refundable/${paymentId}`);
  return response.data;
};

// Get a single refund by ID.
// Response: { success, message, refund }
const getRefund = async (id) => {
  const response = await api.get(`/billing/refunds/${id}`);
  return response.data.refund;
};

// Process a refund. Body: { status, refundMethod?, externalRefundReference?, failureReason? }.
// Response: { success, message, refund }
const processRefund = async (id, payload) => {
  const response = await api.patch(`/billing/refunds/${id}/process`, payload);
  return response.data.refund;
};

// Cancel a refund. Body: { cancelReason? }.
// Response: { success, message, refund }
const cancelRefund = async (id, payload = {}) => {
  const response = await api.patch(`/billing/refunds/${id}/cancel`, payload);
  return response.data.refund;
};

// Create a payment correction. Body: { paymentId, orderId, correctionType, fieldName, previousValue, correctedValue, reason, notes? }.
// Response: { success, message, correction }
const createPaymentCorrection = async (payload) => {
  const response = await api.post(`/billing/payments/${payload.paymentId}/corrections`, payload);
  return response.data.correction;
};

// List payment corrections for a payment.
// Response: { success, message, corrections, pagination }
const listPaymentCorrections = async (paymentId, params = {}) => {
  const response = await api.get(`/billing/payments/${paymentId}/corrections`, { params });
  return response.data;
};

// Analytics: Revenue overview.
// Response: { success, message, data: { grossCollections, successfulRefunds, netCollections, ... } }
const getAnalyticsOverview = async (params = {}) => {
  const response = await api.get("/billing/analytics/overview", { params });
  return response.data.data;
};

// Analytics: Payment method distribution.
// Response: { success, message, data: { distribution, totalAmount, totalCount } }
const getAnalyticsPayments = async (params = {}) => {
  const response = await api.get("/billing/analytics/payments", { params });
  return response.data.data;
};

// Analytics: Refund summary.
// Response: { success, message, data: { totalRequests, succeeded, pending, ... } }
const getAnalyticsRefunds = async (params = {}) => {
  const response = await api.get("/billing/analytics/refunds", { params });
  return response.data.data;
};

// Analytics: Outstanding payments.
// Response: { success, message, data: { unpaid, partiallyPaid, totalOutstanding, ... } }
const getAnalyticsOutstanding = async () => {
  const response = await api.get("/billing/analytics/outstanding");
  return response.data.data;
};

// Analytics: Financial trends (daily).
// Response: { success, message, data: { trends, period, timezone } }
const getAnalyticsTrends = async (params = {}) => {
  const response = await api.get("/billing/analytics/trends", { params });
  return response.data.data;
};

// Analytics: Recent transactions.
// Response: { success, message, data: { transactions, pagination } }
const getAnalyticsTransactions = async (params = {}) => {
  const response = await api.get("/billing/analytics/transactions", { params });
  return response.data.data;
};

const billingService = {
  getPayment,
  generateInvoiceNumber,
  createInvoice,
  listInvoices,
  getInvoice,
  getInvoiceForPrint,
  voidInvoice,
  generateRefundNumber,
  createRefund,
  listRefunds,
  getRefundableAmount,
  getRefund,
  processRefund,
  cancelRefund,
  createPaymentCorrection,
  listPaymentCorrections,
  getAnalyticsOverview,
  getAnalyticsPayments,
  getAnalyticsRefunds,
  getAnalyticsOutstanding,
  getAnalyticsTrends,
  getAnalyticsTransactions,
};

export default billingService;
