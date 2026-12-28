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

import {
  getCustomizationGroups,
  getCustomizationGroup,
  createCustomizationGroup,
  updateCustomizationGroup,
  deleteCustomizationGroup,
  updateCustomizationGroupStatus,
  updateCustomizationOptionStatus,
} from "../controllers/customizationController.js";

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

// Customization group routes (nested under menu items)

// Get all customization groups for a menu item
router.get(
  "/:itemId/customizations",
  authorize(PERMISSIONS.MENU_VIEW),
  getCustomizationGroups
);

// Create a customization group
router.post(
  "/:itemId/customizations",
  authorize(PERMISSIONS.MENU_UPDATE),
  createCustomizationGroup
);

// Get one customization group
router.get(
  "/:itemId/customizations/:groupId",
  authorize(PERMISSIONS.MENU_VIEW),
  getCustomizationGroup
);

// Update a customization group
router.patch(
  "/:itemId/customizations/:groupId",
  authorize(PERMISSIONS.MENU_UPDATE),
  updateCustomizationGroup
);

// Delete a customization group
router.delete(
  "/:itemId/customizations/:groupId",
  authorize(PERMISSIONS.MENU_UPDATE),
  deleteCustomizationGroup
);

// Update customization group status
router.patch(
  "/:itemId/customizations/:groupId/status",
  authorize(PERMISSIONS.MENU_UPDATE),
  updateCustomizationGroupStatus
);

// Update customization option status
router.patch(
  "/:itemId/customizations/:groupId/options/:optionId/status",
  authorize(PERMISSIONS.MENU_UPDATE),
  updateCustomizationOptionStatus
);

export default router;
