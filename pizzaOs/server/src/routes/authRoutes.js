import express from "express";
import rateLimit from "express-rate-limit";

import {
  login,
  refresh,
  logout,
  getMe,
} from "../controllers/authController.js";

import protect from "../middleware/authMiddleware.js";
import { validateLogin } from "../validators/authValidator.js";

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Try again later.",
  },
});

router.post("/login", loginLimiter, validateLogin, login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", protect, getMe);

export default router;