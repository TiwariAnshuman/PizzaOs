import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/authorizeMiddleware.js";
import { PERMISSIONS } from "../constants/permissions.js";

import {
  getOrders,
  getOrder,
  createOrder,
  updateOrderStatus,
} from "../controllers/orderController.js";

const router = express.Router();

// All order routes require authentication.
router.use(protect);

// Get all orders (restaurant-scoped)
router.get(
  "/",
  authorize(PERMISSIONS.ORDERS_VIEW),
  getOrders
);

// Create an order
router.post(
  "/",
  authorize(PERMISSIONS.ORDERS_CREATE),
  createOrder
);

// Get one order
router.get(
  "/:id",
  authorize(PERMISSIONS.ORDERS_VIEW),
  getOrder
);

// Update order status (lifecycle-guarded). Identity from session; body only carries status/note/cancellationReason.
router.patch(
  "/:id/status",
  authorize(PERMISSIONS.ORDERS_UPDATE),
  updateOrderStatus
);

export default router;
