import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/authorizeMiddleware.js";
import { PERMISSIONS } from "../constants/permissions.js";

import {
  getMenuItems,
  getMenuItem,
  createMenuItem,
  updateMenuItem,
  updateMenuItemAvailability,
  updateMenuItemStatus,
} from "../controllers/menuItemController.js";

const router = express.Router();

// All menu item routes require authentication.
router.use(protect);

// Get all menu items
router.get(
  "/",
  authorize(PERMISSIONS.MENU_VIEW),
  getMenuItems
);

// Get one menu item
router.get(
  "/:id",
  authorize(PERMISSIONS.MENU_VIEW),
  getMenuItem
);

// Create menu item
router.post(
  "/",
  authorize(PERMISSIONS.MENU_CREATE),
  createMenuItem
);

// Update menu item
router.patch(
  "/:id",
  authorize(PERMISSIONS.MENU_UPDATE),
  updateMenuItem
);

// Update availability
router.patch(
  "/:id/availability",
  authorize(PERMISSIONS.MENU_UPDATE),
  updateMenuItemAvailability
);

// Update status
router.patch(
  "/:id/status",
  authorize(PERMISSIONS.MENU_UPDATE),
  updateMenuItemStatus
);

export default router;
