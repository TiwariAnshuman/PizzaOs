import { Payment, Order, Refund, Invoice, Restaurant } from "../models/index.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getRestaurantTimezone = async (restaurantId) => {
  const restaurant = await Restaurant.findById(restaurantId).lean();
  return restaurant?.settings?.timezone || "Asia/Kolkata";
};

const parseDateRange = (query, timezone = "Asia/Kolkata") => {
  const now = new Date();
  let startDate, endDate;

  // Get current date in restaurant timezone
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const todayStr = formatter.format(now); // YYYY-MM-DD

  if (query.startDate && query.endDate) {
    // Custom range: interpret as dates in restaurant timezone
    const startParts = query.startDate.split("-");
    const endParts = query.endDate.split("-");
    // Validate date format
    if (startParts.length !== 3 || endParts.length !== 3 ||
        isNaN(Number(startParts[0])) || isNaN(Number(startParts[1])) || isNaN(Number(startParts[2])) ||
        isNaN(Number(endParts[0])) || isNaN(Number(endParts[1])) || isNaN(Number(endParts[2]))) {
      throw createError("Invalid date format. Use YYYY-MM-DD.", 400);
    }
    // Create UTC midnight for the start date in restaurant TZ
    startDate = new Date(`${query.startDate}T00:00:00`);
    if (isNaN(startDate.getTime())) {
      throw createError("Invalid start date", 400);
    }
    // Adjust to UTC by subtracting timezone offset
    const tzOffset = getTimezoneOffset(timezone, startDate);
    startDate = new Date(startDate.getTime() - tzOffset);
    endDate = new Date(`${query.endDate}T23:59:59.999`);
    if (isNaN(endDate.getTime())) {
      throw createError("Invalid end date", 400);
    }
    const tzOffsetEnd = getTimezoneOffset(timezone, endDate);
    endDate = new Date(endDate.getTime() - tzOffsetEnd);
  } else {
    const period = query.period || "last30days";
    switch (period) {
      case "today": {
        const [y, m, d] = todayStr.split("-").map(Number);
        startDate = dateInTimezone(y, m, d, 0, 0, 0, timezone);
        endDate = dateInTimezone(y, m, d, 23, 59, 59, timezone);
        endDate.setMilliseconds(999);
        break;
      }
      case "last7days": {
        const [y, m, d] = todayStr.split("-").map(Number);
        const endD = new Date(Date.UTC(y, m - 1, d));
        const startD = new Date(endD.getTime() - 6 * 24 * 60 * 60 * 1000);
        const sy = startD.getUTCFullYear();
        const sm = startD.getUTCMonth() + 1;
        const sd = startD.getUTCDate();
        startDate = dateInTimezone(sy, sm, sd, 0, 0, 0, timezone);
        endDate = dateInTimezone(y, m, d, 23, 59, 59, timezone);
        endDate.setMilliseconds(999);
        break;
      }
      case "last30days": {
        const [y, m, d] = todayStr.split("-").map(Number);
        const endD = new Date(Date.UTC(y, m - 1, d));
        const startD = new Date(endD.getTime() - 29 * 24 * 60 * 60 * 1000);
        const sy = startD.getUTCFullYear();
        const sm = startD.getUTCMonth() + 1;
        const sd = startD.getUTCDate();
        startDate = dateInTimezone(sy, sm, sd, 0, 0, 0, timezone);
        endDate = dateInTimezone(y, m, d, 23, 59, 59, timezone);
        endDate.setMilliseconds(999);
        break;
      }
      case "thismonth": {
        const [y, m] = todayStr.split("-").map(Number);
        startDate = dateInTimezone(y, m, 1, 0, 0, 0, timezone);
        const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
        endDate = dateInTimezone(y, m, lastDay, 23, 59, 59, timezone);
        endDate.setMilliseconds(999);
        break;
      }
      default: {
        const [y, m, d] = todayStr.split("-").map(Number);
        const endD = new Date(Date.UTC(y, m - 1, d));
        const startD = new Date(endD.getTime() - 29 * 24 * 60 * 60 * 1000);
        const sy = startD.getUTCFullYear();
        const sm = startD.getUTCMonth() + 1;
        const sd = startD.getUTCDate();
        startDate = dateInTimezone(sy, sm, sd, 0, 0, 0, timezone);
        endDate = dateInTimezone(y, m, d, 23, 59, 59, timezone);
        endDate.setMilliseconds(999);
      }
    }
  }

  if (startDate > endDate) {
    throw createError("Invalid date range: startDate must be before endDate", 400);
  }

  return { startDate, endDate };
};

// Helper: create a Date for a specific wall-clock time in a timezone
function dateInTimezone(year, month, day, hour, minute, second, tz) {
  // Use Intl to find the UTC offset for this timezone at this date
  const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
  // Create a date assuming UTC, then adjust
  const utcDate = new Date(dateStr + "Z");
  const offset = getTimezoneOffset(tz, utcDate);
  return new Date(utcDate.getTime() - offset);
}

// Helper: get timezone offset in ms for a given timezone at a given date
function getTimezoneOffset(tz, date) {
  const utcStr = date.toLocaleString("en-US", { timeZone: "UTC" });
  const tzStr = date.toLocaleString("en-US", { timeZone: tz });
  const utcDate = new Date(utcStr);
  const tzDate = new Date(tzStr);
  return tzDate.getTime() - utcDate.getTime();
}

// Update functions that call parseDateRange to pass timezone
// We need to fetch timezone first, so make parseDateRange async-aware by
// having callers fetch tz and pass it. For simplicity, keep sync but
// accept tz param. Callers will be updated.

export const getRevenueOverview = async (restaurantId, query = {}) => {
  const tz = await getRestaurantTimezone(restaurantId);
  const { startDate, endDate } = parseDateRange(query, tz);

  // Gross Collections: sum of successfully collected payments
  const grossResult = await Payment.aggregate([
    {
      $match: {
        restaurantId,
        status: "COMPLETED",
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);
  const grossCollections = grossResult[0]?.total || 0;
  const successfulPaymentCount = grossResult[0]?.count || 0;

  // Successful Refunds: sum of SUCCEEDED refunds
  const refundResult = await Refund.aggregate([
    {
      $match: {
        restaurantId,
        status: "SUCCEEDED",
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);
  const successfulRefunds = refundResult[0]?.total || 0;
  const successfulRefundCount = refundResult[0]?.count || 0;

  // Net Collections = Gross - Successful Refunds
  const netCollections = grossCollections - successfulRefunds;

  // Previous period comparison
  const periodMs = endDate.getTime() - startDate.getTime();
  const prevStart = new Date(startDate.getTime() - periodMs - 1);
  const prevEnd = new Date(startDate.getTime() - 1);

  const prevGrossResult = await Payment.aggregate([
    {
      $match: {
        restaurantId,
        status: "COMPLETED",
        createdAt: { $gte: prevStart, $lte: prevEnd },
      },
    },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  const prevGross = prevGrossResult[0]?.total || 0;

  const prevRefundResult = await Refund.aggregate([
    {
      $match: {
        restaurantId,
        status: "SUCCEEDED",
        createdAt: { $gte: prevStart, $lte: prevEnd },
      },
    },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  const prevRefunds = prevRefundResult[0]?.total || 0;
  const prevNet = prevGross - prevRefunds;

  return {
    grossCollections,
    successfulRefunds,
    netCollections,
    successfulPaymentCount,
    successfulRefundCount,
    previousPeriod: {
      grossCollections: prevGross,
      successfulRefunds: prevRefunds,
      netCollections: prevNet,
    },
    period: { startDate, endDate },
  };
};

export const getPaymentAnalytics = async (restaurantId, query = {}) => {
  const tz = await getRestaurantTimezone(restaurantId);
  const { startDate, endDate } = parseDateRange(query, tz);

  const payments = await Payment.aggregate([
    {
      $match: {
        restaurantId,
        status: "COMPLETED",
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: "$method",
        count: { $sum: 1 },
        amount: { $sum: "$amount" },
      },
    },
    { $sort: { amount: -1 } },
  ]);

  const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalCount = payments.reduce((sum, p) => sum + p.count, 0);

  const distribution = payments.map((p) => ({
    method: p._id,
    count: p.count,
    amount: p.amount,
    percentage: totalAmount > 0 ? Math.round((p.amount / totalAmount) * 10000) / 100 : 0,
  }));

  return {
    distribution,
    totalAmount,
    totalCount,
    period: { startDate, endDate },
  };
};

export const getRefundAnalytics = async (restaurantId, query = {}) => {
  const tz = await getRestaurantTimezone(restaurantId);
  const { startDate, endDate } = parseDateRange(query, tz);

  const refunds = await Refund.aggregate([
    {
      $match: {
        restaurantId,
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        amount: { $sum: "$amount" },
      },
    },
  ]);

  const statusMap = {};
  for (const r of refunds) {
    statusMap[r._id] = { count: r.count, amount: r.amount };
  }

  const totalRequests = refunds.reduce((sum, r) => sum + r.count, 0);
  const totalAmount = refunds.reduce((sum, r) => sum + r.amount, 0);
  const succeeded = statusMap.SUCCEEDED || { count: 0, amount: 0 };
  const pending = statusMap.PENDING || { count: 0, amount: 0 };
  const processing = statusMap.PROCESSING || { count: 0, amount: 0 };
  const failed = statusMap.FAILED || { count: 0, amount: 0 };
  const cancelled = statusMap.CANCELLED || { count: 0, amount: 0 };

  const successRate = totalRequests > 0
    ? Math.round((succeeded.count / totalRequests) * 10000) / 100
    : 0;

  return {
    totalRequests,
    totalAmount,
    succeeded: { count: succeeded.count, amount: succeeded.amount },
    pending: { count: pending.count, amount: pending.amount },
    processing: { count: processing.count, amount: processing.amount },
    failed: { count: failed.count, amount: failed.amount },
    cancelled: { count: cancelled.count, amount: cancelled.amount },
    successRate,
    period: { startDate, endDate },
  };
};

export const getOutstandingPayments = async (restaurantId) => {
  // Outstanding receivables = MAX(totalAmount - totalPaid, 0)
  // Refunded amounts are NOT added back — a refund is money returned to the
  // customer, not new debt. Outstanding represents money still owed by the
  // customer for the order.
  const result = await Order.aggregate([
    {
      $match: {
        restaurantId,
        orderStatus: { $nin: ["CANCELLED"] },
      },
    },
    {
      $project: {
        paymentStatus: 1,
        outstanding: {
          $max: [
            { $subtract: ["$totalAmount", "$totalPaid"] },
            0,
          ],
        },
      },
    },
    {
      $group: {
        _id: "$paymentStatus",
        count: { $sum: 1 },
        outstandingAmount: { $sum: "$outstanding" },
      },
    },
  ]);

  const statusMap = {};
  for (const r of result) {
    statusMap[r._id] = { count: r.count, outstandingAmount: r.outstandingAmount };
  }

  const unpaid = statusMap.UNPAID || { count: 0, outstandingAmount: 0 };
  const partiallyPaid = statusMap.PARTIALLY_PAID || { count: 0, outstandingAmount: 0 };

  // Only UNPAID and PARTIALLY_PAID orders have outstanding receivables.
  // PARTIALLY_REFUNDED orders were fully paid before refunding, so outstanding = 0.
  const totalOutstanding = (unpaid.outstandingAmount || 0) + (partiallyPaid.outstandingAmount || 0);
  const ordersWithOutstanding = (unpaid.count || 0) + (partiallyPaid.count || 0);

  return {
    unpaid: { count: unpaid.count || 0, outstandingAmount: unpaid.outstandingAmount || 0 },
    partiallyPaid: { count: partiallyPaid.count || 0, outstandingAmount: partiallyPaid.outstandingAmount || 0 },
    partiallyRefunded: { count: statusMap.PARTIALLY_REFUNDED?.count || 0, outstandingAmount: 0 },
    paid: { count: (statusMap.PAID?.count || 0) + (statusMap.REFUNDED?.count || 0) },
    fullyPaid: { count: statusMap.PAID?.count || 0 },
    fullyRefunded: { count: statusMap.REFUNDED?.count || 0 },
    totalOutstanding: Math.max(0, totalOutstanding),
    ordersWithOutstanding,
  };
};

export const getFinancialTrends = async (restaurantId, query = {}) => {
  const tz = await getRestaurantTimezone(restaurantId);
  const { startDate, endDate } = parseDateRange(query, tz);

  const grossByDay = await Payment.aggregate([
    {
      $match: {
        restaurantId,
        status: "COMPLETED",
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: tz } },
        grossCollections: { $sum: "$amount" },
        paymentCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const refundsByDay = await Refund.aggregate([
    {
      $match: {
        restaurantId,
        status: "SUCCEEDED",
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: tz } },
        successfulRefunds: { $sum: "$amount" },
        refundCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const refundMap = {};
  for (const r of refundsByDay) {
    refundMap[r._id] = r;
  }

  const trends = grossByDay.map((g) => {
    const refund = refundMap[g._id] || { successfulRefunds: 0, refundCount: 0 };
    return {
      date: g._id,
      grossCollections: g.grossCollections,
      paymentCount: g.paymentCount,
      successfulRefunds: refund.successfulRefunds,
      refundCount: refund.refundCount,
      netCollections: g.grossCollections - refund.successfulRefunds,
    };
  });

  // Include days with only refunds (no payments)
  for (const r of refundsByDay) {
    if (!trends.find((t) => t.date === r._id)) {
      trends.push({
        date: r._id,
        grossCollections: 0,
        paymentCount: 0,
        successfulRefunds: r.successfulRefunds,
        refundCount: r.refundCount,
        netCollections: -r.successfulRefunds,
      });
    }
  }

  trends.sort((a, b) => a.date.localeCompare(b.date));

  return {
    trends,
    period: { startDate, endDate },
    timezone: tz,
  };
};

export const getRecentTransactions = async (restaurantId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const tz = await getRestaurantTimezone(restaurantId);
  const { startDate, endDate } = parseDateRange(query, tz);

  // Fetch recent payments
  const payments = await Payment.find({
    restaurantId,
    createdAt: { $gte: startDate, $lte: endDate },
  })
    .populate("orderId", "orderNumber")
    .sort({ createdAt: -1 })
    .limit(limit * 2)
    .lean();

  // Fetch recent refunds
  const refunds = await Refund.find({
    restaurantId,
    createdAt: { $gte: startDate, $lte: endDate },
  })
    .populate("orderId", "orderNumber")
    .sort({ createdAt: -1 })
    .limit(limit * 2)
    .lean();

  // Merge and sort by date
  const transactions = [];

  for (const p of payments) {
    transactions.push({
      type: "PAYMENT",
      id: p._id,
      orderNumber: p.orderId?.orderNumber || "—",
      amount: p.amount,
      method: p.method,
      status: p.status,
      createdAt: p.createdAt,
    });
  }

  for (const r of refunds) {
    transactions.push({
      type: "REFUND",
      id: r._id,
      orderNumber: r.orderId?.orderNumber || "—",
      amount: r.amount,
      method: r.refundMethod || "—",
      status: r.status,
      createdAt: r.createdAt,
    });
  }

  transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = transactions.length;
  const paginated = transactions.slice(skip, skip + limit);

  return {
    transactions: paginated,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: skip + limit < total,
      hasPrevPage: page > 1,
    },
    period: { startDate, endDate },
  };
};
