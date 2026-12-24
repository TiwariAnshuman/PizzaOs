
import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/authorizeMiddleware.js";
import { PERMISSIONS } from "../constants/permissions.js";

import {
  getStaff,
  getStaffMember,
  createStaffMember,
  editStaffMember,
  changeStaffStatus,
} from "../controllers/staffController.js";

const router = express.Router();

// All staff routes require authentication.
router.use(protect);

// Get all staff members
router.get(
  "/",
  authorize(PERMISSIONS.USERS_VIEW),
  getStaff
);

// Get one staff member
router.get(
  "/:id",
  authorize(PERMISSIONS.USERS_VIEW),
  getStaffMember
);

// Create staff member
router.post(
  "/",
  authorize(PERMISSIONS.USERS_CREATE),
  createStaffMember
);

// Update staff member
router.patch(
  "/:id",
  authorize(PERMISSIONS.USERS_UPDATE),
  editStaffMember
);

// Activate or deactivate staff member
router.patch(
  "/:id/status",
  authorize(PERMISSIONS.USERS_UPDATE),
  changeStaffStatus
);

export default router;
