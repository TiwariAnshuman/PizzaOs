import * as orderService from "../services/orderService.js";
import { resolvePublicRestaurant } from "../services/publicMenuService.js";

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

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
