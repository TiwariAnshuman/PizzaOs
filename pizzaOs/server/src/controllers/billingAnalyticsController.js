import * as analyticsService from "../services/billingAnalyticsService.js";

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

export const getOverview = async (req, res) => {
  try {
    const data = await analyticsService.getRevenueOverview(req.user.restaurantId, req.query);
    return res.status(200).json({ success: true, message: "Revenue overview retrieved", data });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getPayments = async (req, res) => {
  try {
    const data = await analyticsService.getPaymentAnalytics(req.user.restaurantId, req.query);
    return res.status(200).json({ success: true, message: "Payment analytics retrieved", data });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getRefunds = async (req, res) => {
  try {
    const data = await analyticsService.getRefundAnalytics(req.user.restaurantId, req.query);
    return res.status(200).json({ success: true, message: "Refund analytics retrieved", data });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getOutstanding = async (req, res) => {
  try {
    const data = await analyticsService.getOutstandingPayments(req.user.restaurantId);
    return res.status(200).json({ success: true, message: "Outstanding payments retrieved", data });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getTrends = async (req, res) => {
  try {
    const data = await analyticsService.getFinancialTrends(req.user.restaurantId, req.query);
    return res.status(200).json({ success: true, message: "Financial trends retrieved", data });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getTransactions = async (req, res) => {
  try {
    const data = await analyticsService.getRecentTransactions(req.user.restaurantId, req.query);
    return res.status(200).json({ success: true, message: "Recent transactions retrieved", data });
  } catch (error) {
    return handleError(res, error);
  }
};
