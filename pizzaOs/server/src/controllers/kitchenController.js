import * as orderService from "../services/orderService.js";
import { ORDER_STATUSES, ORDER_STATUS_VALUES } from "../constants/orderConstants.js";
import { getIO } from "../socket/index.js";

// Kitchen-specific allowed transitions.
const KITCHEN_TRANSITIONS = {
  [ORDER_STATUSES.PENDING]: [ORDER_STATUSES.CONFIRMED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.CONFIRMED]: [ORDER_STATUSES.PREPARING, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.PREPARING]: [ORDER_STATUSES.READY],
  [ORDER_STATUSES.READY]: [],
  [ORDER_STATUSES.COMPLETED]: [],
  [ORDER_STATUSES.CANCELLED]: [],
};

const ACTIVE_KITCHEN_STATUSES = [
  ORDER_STATUSES.PENDING,
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.READY,
];

const handleError = (res, error) => {
  if (error.name === "ValidationError") {
    return res.status(400).json({ success: false, message: error.message });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid order ID" });
  }
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : "Internal server error",
  });
};

// GET KITCHEN ORDERS
export const getKitchenOrders = async (req, res) => {
  try {
    const query = { ...req.query };

    if (!query.status) {
      query.status = ACTIVE_KITCHEN_STATUSES.join(",");
    }

    const result = await orderService.listOrders(req.user.restaurantId, query);

    return res.status(200).json({
      success: true,
      message: "Kitchen orders retrieved successfully",
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET SINGLE KITCHEN ORDER
export const getKitchenOrder = async (req, res) => {
  try {
    const order = await orderService.getOrderById(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Kitchen order retrieved successfully",
      order,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE KITCHEN ORDER STATUS
export const updateKitchenOrderStatus = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const newStatus = body.status;

    if (!newStatus || !ORDER_STATUS_VALUES.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${ORDER_STATUS_VALUES.join(", ")}`,
      });
    }

    const current = await orderService.getOrderById(
      req.user.restaurantId,
      req.params.id
    );

    const allowed = KITCHEN_TRANSITIONS[current.orderStatus] || [];
    if (!allowed.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: `Kitchen cannot transition from ${current.orderStatus} to ${newStatus}`,
      });
    }

    const order = await orderService.updateOrderStatus(
      req.user.restaurantId,
      req.user.id,
      req.params.id,
      newStatus,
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
      message: "Kitchen order status updated successfully",
      order,
    });
  } catch (error) {
    return handleError(res, error);
  }
};