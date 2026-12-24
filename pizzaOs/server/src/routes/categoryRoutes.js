import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/authorizeMiddleware.js";
import { PERMISSIONS } from "../constants/permissions.js";

import {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  updateCategoryStatus,
  deleteCategory,
} from "../controllers/categoryController.js";

const router = express.Router();

// All category routes require authentication.
router.use(protect);

// Get all categories
router.get(
  "/",
  authorize(PERMISSIONS.MENU_VIEW),
  getCategories
);

// Get one category
router.get(
  "/:id",
  authorize(PERMISSIONS.MENU_VIEW),
  getCategory
);

// Create category
router.post(
  "/",
  authorize(PERMISSIONS.MENU_CREATE),
  createCategory
);

// Update category
router.patch(
  "/:id",
  authorize(PERMISSIONS.MENU_UPDATE),
  updateCategory
);

// Activate or deactivate category
router.patch(
  "/:id/status",
  authorize(PERMISSIONS.MENU_UPDATE),
  updateCategoryStatus
);

// Delete category
router.delete(
  "/:id",
  authorize(PERMISSIONS.MENU_DELETE),
  deleteCategory
);

export default router;
