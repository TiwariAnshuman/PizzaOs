import jwt from "jsonwebtoken";
import { Order } from "../models/index.js";

const trackingAuth = async (socket, next) => {
  try {
    const token =
      socket.handshake.auth && socket.handshake.auth.token
        ? socket.handshake.auth.token
        : null;

    if (!token) {
      return next(new Error("Tracking token is required"));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch (error) {
      return next(new Error("Invalid or expired tracking token"));
    }

    if (decoded.tokenType !== "order-tracking") {
      return next(new Error("Invalid tracking token type"));
    }

    const order = await Order.findById(decoded.orderId).lean();
    if (!order) {
      return next(new Error("Order not found"));
    }

    if (order.restaurantId.toString() !== decoded.restaurantId) {
      return next(new Error("Order restaurant mismatch"));
    }

    socket.orderId = order._id.toString();
    socket.restaurantId = order.restaurantId.toString();
    socket.orderNumber = order.orderNumber;
    socket.orderStatus = order.orderStatus;

    return next();
  } catch (error) {
    return next(new Error("Tracking authorization failed"));
  }
};

export default trackingAuth;
