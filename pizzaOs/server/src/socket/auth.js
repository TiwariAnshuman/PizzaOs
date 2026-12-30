import jwt from "jsonwebtoken";
import { User, Order } from "../models/index.js";

const STAFF_ROLES = ["admin", "manager", "kitchen"];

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

    // Staff access token (no tokenType field)
    if (!decoded.tokenType) {
      if (!decoded.id || !decoded.restaurantId || !decoded.role) {
        return next(new Error("Invalid access token"));
      }

      if (!STAFF_ROLES.includes(decoded.role)) {
        return next(new Error("Insufficient permissions for kitchen updates"));
      }

      const user = await User.findById(decoded.id).select("-password -refreshTokenHash");
      if (!user || !user.isActive) {
        return next(new Error("Account is unavailable"));
      }

      if (user.restaurantId.toString() !== decoded.restaurantId) {
        return next(new Error("Invalid authentication context"));
      }

      socket.userId = user._id.toString();
      socket.restaurantId = user.restaurantId.toString();
      socket.role = user.role;
      socket.isStaff = true;

      return next();
    }

    // Customer tracking token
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
    socket.isStaff = false;

    return next();
  } catch (error) {
    return next(new Error("Tracking authorization failed"));
  }
};

export default trackingAuth;