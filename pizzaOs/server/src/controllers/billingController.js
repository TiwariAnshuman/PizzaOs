import * as billingService from "../services/billingService.js";
import { Order, Invoice, Refund, PaymentCorrection } from "../models/index.js";

const handleError = (res, error) => {
  if (error.name === "ValidationError") {
    return res.status(400).json({ success: false, message: error.message });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid ID" });
  }
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : "Internal server error",
  });
};

// RECORD PAYMENT
export const recordPayment = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};

    const payment = await billingService.recordPayment(req.user.restaurantId, {
      orderId: body.orderId,
      amount: body.amount,
      method: body.method,
      transactionRef: body.transactionRef,
      notes: body.notes,
      idempotencyKey: body.idempotencyKey,
      recordedBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Payment recorded successfully",
      payment,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// LIST PAYMENTS
export const listPayments = async (req, res) => {
  try {
    const result = await billingService.listPayments(
      req.user.restaurantId,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: "Payments retrieved successfully",
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET PAYMENT BY ID
export const getPayment = async (req, res) => {
  try {
    const payment = await billingService.getPaymentById(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Payment retrieved successfully",
      payment,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET ORDER PAYMENTS
export const getOrderPayments = async (req, res) => {
  try {
    const result = await billingService.getOrderPayments(
      req.user.restaurantId,
      req.params.orderId
    );

    return res.status(200).json({
      success: true,
      message: "Order payments retrieved successfully",
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET PAYMENT SUMMARY
export const getPaymentSummary = async (req, res) => {
  try {
    const summary = await billingService.calculatePaymentSummary(
      req.user.restaurantId,
      req.params.orderId
    );

    return res.status(200).json({
      success: true,
      message: "Payment summary retrieved successfully",
      summary,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GENERATE INVOICE NUMBER
export const generateInvoiceNumber = async (req, res) => {
  try {
    const invoiceNumber = await billingService.generateInvoiceNumber(
      req.user.restaurantId
    );

    return res.status(200).json({
      success: true,
      message: "Invoice number generated successfully",
      invoiceNumber,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CREATE INVOICE
export const createInvoice = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};

    const invoice = await billingService.createInvoice(
      req.user.restaurantId,
      {
        orderId: body.orderId,
        issuedBy: req.user.id,
      }
    );

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully",
      invoice,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// LIST INVOICES
export const listInvoices = async (req, res) => {
  try {
    const result = await billingService.listInvoices(
      req.user.restaurantId,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: "Invoices retrieved successfully",
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET INVOICE BY ID
export const getInvoice = async (req, res) => {
  try {
    const invoice = await billingService.getInvoiceById(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Invoice retrieved successfully",
      invoice,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET INVOICE FOR PRINT
export const getInvoiceForPrint = async (req, res) => {
  try {
    const invoice = await billingService.getInvoiceForPrint(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Invoice retrieved for print successfully",
      invoice,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// VOID INVOICE
export const voidInvoice = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};

    const invoice = await billingService.voidInvoice(
      req.user.restaurantId,
      req.params.id,
      {
        voidedBy: req.user.id,
        voidReason: body.voidReason,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Invoice voided successfully",
      invoice,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GENERATE REFUND NUMBER
export const generateRefundNumber = async (req, res) => {
  try {
    const refundNumber = await billingService.generateRefundNumber(
      req.user.restaurantId
    );

    return res.status(200).json({
      success: true,
      message: "Refund number generated successfully",
      refundNumber,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CREATE REFUND
export const createRefund = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};

    const refund = await billingService.createRefund(
      req.user.restaurantId,
      {
        paymentId: body.paymentId,
        orderId: body.orderId,
        amount: body.amount,
        reason: body.reason,
        notes: body.notes,
        idempotencyKey: body.idempotencyKey,
        initiatedBy: req.user.id,
      }
    );

    return res.status(201).json({
      success: true,
      message: "Refund created successfully",
      refund,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// LIST REFUNDS
export const listRefunds = async (req, res) => {
  try {
    const result = await billingService.listRefunds(
      req.user.restaurantId,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: "Refunds retrieved successfully",
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET REFUND BY ID
export const getRefund = async (req, res) => {
  try {
    const refund = await billingService.getRefundById(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Refund retrieved successfully",
      refund,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// PROCESS REFUND
export const processRefund = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};

    const refund = await billingService.processRefund(
      req.user.restaurantId,
      req.params.id,
      {
        status: body.status,
        refundMethod: body.refundMethod,
        externalRefundReference: body.externalRefundReference,
        failureReason: body.failureReason,
        processedBy: req.user.id,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Refund processed successfully",
      refund,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CANCEL REFUND
export const cancelRefund = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};

    const refund = await billingService.cancelRefund(
      req.user.restaurantId,
      req.params.id,
      {
        cancelledBy: req.user.id,
        cancelReason: body.cancelReason,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Refund cancelled successfully",
      refund,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET REFUNDABLE AMOUNT FOR A PAYMENT
export const getRefundableAmount = async (req, res) => {
  try {
    const result = await billingService.calculateRefundableAmount(
      req.user.restaurantId,
      req.params.paymentId
    );

    return res.status(200).json({
      success: true,
      message: "Refundable amount calculated successfully",
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CREATE PAYMENT CORRECTION
export const createPaymentCorrection = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};

    const correction = await billingService.createPaymentCorrection(
      req.user.restaurantId,
      {
        paymentId: body.paymentId,
        orderId: body.orderId,
        correctionType: body.correctionType,
        fieldName: body.fieldName,
        previousValue: body.previousValue,
        correctedValue: body.correctedValue,
        reason: body.reason,
        notes: body.notes,
        correctedBy: req.user.id,
      }
    );

    return res.status(201).json({
      success: true,
      message: "Payment correction recorded successfully",
      correction,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// LIST PAYMENT CORRECTIONS
export const listPaymentCorrections = async (req, res) => {
  try {
    const result = await billingService.listPaymentCorrections(
      req.user.restaurantId,
      { ...req.query, paymentId: req.params.id }
    );

    return res.status(200).json({
      success: true,
      message: "Payment corrections retrieved successfully",
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};