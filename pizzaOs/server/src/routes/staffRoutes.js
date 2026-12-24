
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

// View staff
router.get(
  "/",
  authorize(PERMISSIONS.USERS_VIEW),
  getStaff
);

router.get(
  "/:id",
  authorize(PERMISSIONS.USERS_VIEW),
  getStaffMember
);

// Create staff
router.post(
  "/",
  authorize(PERMISSIONS.USERS_CREATE),
  createStaffMember
);

// Update staff details
router.patch(
  "/:id",
  authorize(PERMISSIONS.USERS_UPDATE),
  editStaffMember
);

// Activate / deactivate staff
router.patch(
  "/:id/status",
  authorize(PERMISSIONS.USERS_DELETE),
  changeStaffStatus
);

export default router;
