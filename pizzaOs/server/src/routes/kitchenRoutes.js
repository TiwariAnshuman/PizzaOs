import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/authorizeMiddleware.js";
import { PERMISSIONS } from "../constants/permissions.js";

import {
  getKitchenOrders,
  getKitchenOrder,
  updateKitchenOrderStatus,
} from "../controllers/kitchenController.js";

const router = express.Router();

// All kitchen routes require authentication.
router.use(protect);

// Get kitchen orders (active queue)
router.get(
  "/orders",
  authorize(PERMISSIONS.KITCHEN_VIEW),
  getKitchenOrders
);

// Get single kitchen order
router.get(
  "/orders/:id",
  authorize(PERMISSIONS.KITCHEN_VIEW),
  getKitchenOrder
);

// Update kitchen order status
router.patch(
  "/orders/:id/status",
  authorize(PERMISSIONS.KITCHEN_UPDATE),
  updateKitchenOrderStatus
);

export default router;