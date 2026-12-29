import express from "express";
import rateLimit from "express-rate-limit";

import { createCustomerOrder } from "../controllers/orderController.js";

const router = express.Router();

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many orders. Try again later.",
  },
});

router.post("/", orderLimiter, createCustomerOrder);

export default router;
