import jwt from "jsonwebtoken";
import * as orderService from "../services/orderService.js";
import { resolvePublicRestaurant } from "../services/publicMenuService.js";
import { Order } from "../models/index.js";
import { generateTrackingToken } from "../utils/generateTrackingToken.js";
import { normalizePhone, isValidIndianMobile } from "../utils/phoneUtils.js";
import { getIO } from "../socket/index.js";

const handleError = (res, error) => {
  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid order ID",
    });
  }

  return res.status(error.statusCode || 500).json({
    success: false,
    message:
      error.statusCode
        ? error.message
        : "Internal server error",
  });
};

// GET ALL ORDERS
export const getOrders = async (req, res) => {
  try {
    const result = await orderService.listOrders(
      req.user.restaurantId,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: "Orders retrieved successfully",
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET SINGLE ORDER
export const getOrder = async (req, res) => {
  try {
    const order = await orderService.getOrderById(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Order retrieved successfully",
      order,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE ORDER STATUS (lifecycle-guarded). Identity (restaurant/user) comes from the session;
// any client-supplied restaurantId/changedBy in the body is ignored.
export const updateOrderStatus = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const order = await orderService.updateOrderStatus(
      req.user.restaurantId,
      req.user.id,
      req.params.id,
      body.status,
      body.note,
      body.cancellationReason
    );

const io = getIO();
io.to(`order:${order._id}`).emit("order:statusUpdated", {
  orderNumber: order.orderNumber,
  currentStatus: order.orderStatus,
  updatedAt: order.updatedAt,
  restaurantId: order.restaurantId,
});
io.to(`restaurant:${order.restaurantId}`).emit("kitchen:orderUpdated", {
  orderId: order._id,
  orderNumber: order.orderNumber,
  status: order.orderStatus,
  eventType: "status_changed",
  timestamp: order.updatedAt,
});

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CREATE ORDER
export const createOrder = async (req, res) => {
  try {
    const order = await orderService.createOrder(
      req.user.restaurantId,
      req.user.id,
      req.body
    );

    const io = getIO();
    io.to(`restaurant:${order.restaurantId}`).emit("kitchen:orderCreated", {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: order.orderStatus,
      eventType: "order_created",
      timestamp: order.createdAt,
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      order,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CREATE CUSTOMER ORDER (unauthenticated, public)
export const createCustomerOrder = async (req, res) => {
  try {
    const restaurant = await resolvePublicRestaurant(req.body.restaurantSlug);
    const order = await orderService.createCustomerOrder(restaurant, req.body);

    const io = getIO();
    io.to(`restaurant:${order.restaurantId}`).emit("kitchen:orderCreated", {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: order.orderStatus,
      eventType: "order_created",
      timestamp: order.createdAt,
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
      trackingToken: generateTrackingToken(order._id, order.restaurantId),
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET TRACKING TOKEN (public, phone-verified)
export const getTrackingToken = async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const { phone } = req.query;

    if (!orderNumber || typeof orderNumber !== "string") {
      return res.status(400).json({
        success: false,
        message: "Order number is required",
      });
    }

    const normalizedPhone = normalizePhone(phone);
    if (!isValidIndianMobile(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid 10-digit Indian mobile number.",
      });
    }

    const order = await Order.findOne({
      orderNumber: orderNumber.trim(),
    }).lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const storedPhone = normalizePhone(order.customerPhone);
    if (storedPhone !== normalizedPhone) {
      return res.status(403).json({
        success: false,
        message: "Phone does not match the order",
      });
    }

      return res.status(200).json({
        success: true,
        message: "Tracking token issued",
        trackingToken: generateTrackingToken(order._id, order.restaurantId),
        orderNumber: order.orderNumber,
      });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET TRACKING SUMMARY (public, bearer tracking-token authenticated)
export const getTrackingSummary = async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Tracking token is required",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired tracking token",
      });
    }

    if (decoded.tokenType !== "order-tracking") {
      return res.status(401).json({
        success: false,
        message: "Invalid tracking token type",
      });
    }

    const order = await Order.findById(decoded.orderId).lean();
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Tracking summary retrieved",
      order: {
        orderNumber: order.orderNumber,
        orderType: order.orderType,
        orderStatus: order.orderStatus,
        customerName: order.customerName,
        createdAt: order.createdAt,
        orderItems: (order.orderItems || []).map((item) => ({
          itemName: item.itemName,
          quantity: item.quantity,
          itemTotal: item.itemTotal,
          selectedCustomizations: (item.selectedCustomizations || []).map(
            (c) => ({
              groupName: c.groupName,
              optionName: c.optionName,
            })
          ),
        })),
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        totalAmount: order.totalAmount,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
